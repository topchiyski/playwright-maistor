/**
 * The last check before the site is published: it searches every file of the site folder, the
 * entries of trace archives included, for the values of the publishing job's secrets and for a list
 * of words that must never be public. Any hit fails the publishing job.
 *
 * GitHub hides secrets in logs, not in files a workflow publishes; error text in a report could carry
 * one. See docs/decisions/0010.
 *
 * Run: node scripts/check-site-for-secrets.ts [--secret-values-only] <site folder> <names of secret variables...>
 *   The values come from those environment variables; empty ones are left out.
 *   SITE_CHECK_TERMS holds the words, one per line, matched case-insensitively as whole words or
 *   phrases; a line written /like this/ is a regular expression. Without it the check fails.
 *   --secret-values-only searches for the secret values and not the words. It is for public
 *   third-party files copied unchanged from a registry (an image's node_modules), whose ordinary text
 *   contains common words from the list; see docs/decisions/0018. With no secret value set it fails,
 *   because it would check nothing.
 * It prints where a hit is and the number of the value or word, never the value or the word.
 *
 * Built only on Node.js itself, so the publishing job runs it without installing anything.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

export interface SiteFile {
  readonly name: string;
  readonly content: Buffer;
}

export interface SiteCheckResult {
  readonly hits: readonly string[];
  readonly textFilesChecked: number;
  readonly archiveEntriesChecked: number;
  readonly binaryFilesSkipped: number;
  readonly unreadable: readonly string[];
}

/** Values shorter than this are too short to search for without false hits. */
const shortestSecret = 6;

/** A zip archive written into a text file as a data address. */
const embeddedArchivePattern = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/g;

/** Files with a NUL byte near the start are images, videos or fonts: no text to search. */
export function looksBinary(content: Buffer): boolean {
  return content.subarray(0, 4096).includes(0);
}

function escapeForPattern(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

/** A whole word or phrase, case-insensitive; a word edge applies only where the term has a letter or digit. */
export function termPattern(term: string): RegExp {
  if (term.length > 2 && term.startsWith('/') && term.endsWith('/')) {
    return new RegExp(term.slice(1, -1), 'iu');
  }
  const escaped = escapeForPattern(term).replaceAll(/\s+/g, String.raw`\s+`);
  const before = /^[\p{L}\p{N}_]/u.test(term) ? String.raw`(?<![\p{L}\p{N}_])` : '';
  const after = /[\p{L}\p{N}_]$/u.test(term) ? String.raw`(?![\p{L}\p{N}_])` : '';
  return new RegExp(`${before}${escaped}${after}`, 'iu');
}

/** The forms a secret value can take in a file: as it is, and as it appears in an address. */
function secretForms(value: string): string[] {
  const forms = new Set([value.toLowerCase(), encodeURIComponent(value).toLowerCase()]);
  return [...forms];
}

/** Reads the entries of a zip archive (stored or deflated), as Playwright writes its traces. */
export function readZipEntries(archive: Buffer): SiteFile[] {
  const endOfCentralDirectorySignature = 0x06_05_4b_50;
  let endOfCentralDirectoryOffset = -1;
  for (let offset = archive.length - 22; offset >= Math.max(0, archive.length - 65_557); offset--) {
    if (archive.readUInt32LE(offset) === endOfCentralDirectorySignature) {
      endOfCentralDirectoryOffset = offset;
      break;
    }
  }
  if (endOfCentralDirectoryOffset === -1) {
    throw new Error('no end of central directory');
  }
  const entryCount = archive.readUInt16LE(endOfCentralDirectoryOffset + 10);
  let headerOffset = archive.readUInt32LE(endOfCentralDirectoryOffset + 16);
  const entries: SiteFile[] = [];
  for (let entryNumber = 1; entryNumber <= entryCount; entryNumber++) {
    if (archive.readUInt32LE(headerOffset) !== 0x02_01_4b_50) {
      throw new Error('broken central directory');
    }
    const compressionMethod = archive.readUInt16LE(headerOffset + 10);
    const compressedSize = archive.readUInt32LE(headerOffset + 20);
    const nameLength = archive.readUInt16LE(headerOffset + 28);
    const extraLength = archive.readUInt16LE(headerOffset + 30);
    const commentLength = archive.readUInt16LE(headerOffset + 32);
    const localHeaderOffset = archive.readUInt32LE(headerOffset + 42);
    const name = archive.toString('utf8', headerOffset + 46, headerOffset + 46 + nameLength);
    if (compressedSize === 0xff_ff_ff_ff || localHeaderOffset === 0xff_ff_ff_ff) {
      throw new Error(`${name}: zip64 entries are not read`);
    }
    const compressedContentStart =
      localHeaderOffset + 30 + archive.readUInt16LE(localHeaderOffset + 26) + archive.readUInt16LE(localHeaderOffset + 28);
    const compressedContent = archive.subarray(compressedContentStart, compressedContentStart + compressedSize);
    if (compressionMethod === 0) {
      entries.push({ name, content: compressedContent });
    } else if (compressionMethod === 8) {
      entries.push({ name, content: inflateRawSync(compressedContent) });
    } else {
      throw new Error(`${name}: compression method ${String(compressionMethod)} is not read`);
    }
    headerOffset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Checks the given files for secret values and words. Pure: the caller reads the files. */
export function checkSiteFiles(files: readonly SiteFile[], secretValues: readonly string[], terms: readonly string[]): SiteCheckResult {
  const secretFormsBySecret = secretValues.filter((value) => value.length >= shortestSecret).map((value) => secretForms(value));
  const patterns = terms.map((term) => termPattern(term));
  const hits: string[] = [];
  const unreadable: string[] = [];
  let textFilesChecked = 0;
  let archiveEntriesChecked = 0;
  let binaryFilesSkipped = 0;

  const checkText = (location: string, text: string): void => {
    const lowerText = text.toLowerCase();
    secretFormsBySecret.forEach((forms, secretIndex) => {
      if (forms.some((form) => lowerText.includes(form))) {
        hits.push(`secret value ${String(secretIndex + 1)} in ${location}`);
      }
    });
    patterns.forEach((pattern, patternIndex) => {
      if (pattern.test(text)) {
        hits.push(`word ${String(patternIndex + 1)} in ${location}`);
      }
    });
  };

  const checkArchive = (location: string, archive: Buffer): void => {
    try {
      for (const entry of readZipEntries(archive)) {
        if (looksBinary(entry.content)) {
          binaryFilesSkipped++;
          continue;
        }
        checkText(`${location}:${entry.name}`, entry.content.toString('utf8'));
        archiveEntriesChecked++;
      }
    } catch (error: unknown) {
      unreadable.push(`${location} (${error instanceof Error ? error.message : 'unknown reason'})`);
    }
  };

  for (const file of files) {
    if (file.name.toLowerCase().endsWith('.zip')) {
      checkArchive(file.name, file.content);
      continue;
    }
    if (looksBinary(file.content)) {
      binaryFilesSkipped++;
      continue;
    }
    const fileText = file.content.toString('utf8');
    checkText(file.name, fileText);
    textFilesChecked++;
    // Playwright's standard report keeps its test data in index.html, as a zip archive in base64.
    let embeddedArchiveNumber = 0;
    for (const match of fileText.matchAll(embeddedArchivePattern)) {
      embeddedArchiveNumber++;
      checkArchive(`${file.name} (embedded archive ${String(embeddedArchiveNumber)})`, Buffer.from(match[1] ?? '', 'base64'));
    }
  }
  return { hits, textFilesChecked, archiveEntriesChecked, binaryFilesSkipped, unreadable };
}

function readFolder(folder: string, rootFolder = folder): SiteFile[] {
  return readdirSync(folder).flatMap((entryName) => {
    const entryPath = path.join(folder, entryName);
    return statSync(entryPath).isDirectory()
      ? readFolder(entryPath, rootFolder)
      : [{ name: path.relative(rootFolder, entryPath), content: readFileSync(entryPath) }];
  });
}

export type CheckRequest =
  | {
      readonly kind: 'ready';
      readonly folder: string;
      readonly secretValues: readonly string[];
      readonly terms: readonly string[];
      readonly secretValuesOnly: boolean;
    }
  | { readonly kind: 'refused'; readonly message: string; readonly exitCode: number };

const secretValuesOnlyFlag = '--secret-values-only';

/** Reads the command line and the environment into what to check, or a plain reason to refuse. Pure. */
export function readCheckRequest(argumentList: readonly string[], environment: Readonly<Record<string, string | undefined>>): CheckRequest {
  const secretValuesOnly = argumentList.includes(secretValuesOnlyFlag);
  const [folder, ...secretNames] = argumentList.filter((argument) => argument !== secretValuesOnlyFlag);
  if (folder === undefined) {
    return {
      kind: 'refused',
      message: `Usage: node scripts/check-site-for-secrets.ts [${secretValuesOnlyFlag}] <site folder> <names of secret variables...>`,
      exitCode: 2,
    };
  }
  const secretValues = secretNames.map((name) => environment[name] ?? '').filter((value) => value !== '');
  if (secretValuesOnly) {
    if (secretValues.length === 0) {
      return { kind: 'refused', message: 'No secret value is set, so a check for secret values only would check nothing.', exitCode: 1 };
    }
    return { kind: 'ready', folder, secretValues, terms: [], secretValuesOnly };
  }
  const termsText = environment['SITE_CHECK_TERMS'];
  if (termsText === undefined || termsText.trim() === '') {
    return { kind: 'refused', message: 'SITE_CHECK_TERMS is not set, so the site cannot be checked. It is not published.', exitCode: 1 };
  }
  const terms = termsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return { kind: 'ready', folder, secretValues, terms, secretValuesOnly };
}

function main(): number {
  const request = readCheckRequest(process.argv.slice(2), process.env);
  if (request.kind === 'refused') {
    console.error(request.message);
    return request.exitCode;
  }
  const { folder, secretValues, terms } = request;
  const siteCheck = checkSiteFiles(readFolder(folder), secretValues, terms);
  console.log(
    `Checked ${String(siteCheck.textFilesChecked)} text files and ${String(siteCheck.archiveEntriesChecked)} archive entries ` +
      `for ${String(secretValues.length)} secret values and ${String(terms.length)} words` +
      `${request.secretValuesOnly ? ' (secret values only)' : ''}; ${String(siteCheck.binaryFilesSkipped)} binary files skipped.`,
  );
  for (const hit of siteCheck.hits) {
    console.error(`Found: ${hit}`);
  }
  for (const unreadableLocation of siteCheck.unreadable) {
    console.error(`Could not read: ${unreadableLocation}`);
  }
  if (siteCheck.hits.length > 0 || siteCheck.unreadable.length > 0) {
    console.error('The site is not published.');
    return 1;
  }
  console.log('No secret value and no listed word found.');
  return 0;
}

if (import.meta.main) {
  process.exitCode = main();
}
