/**
 * The last check before the site is published: it searches every file of the site folder, the
 * entries of trace archives included, for the values of the publishing job's secrets and for a list
 * of words that must never be public. Any hit fails the publishing job.
 *
 * GitHub hides secrets in logs, not in files a workflow publishes; error text in a report could carry
 * one. See docs/decisions/0010.
 *
 * Run: node scripts/check-site-for-secrets.ts <site folder> <names of secret variables...>
 *   The values come from those environment variables; empty ones are left out.
 *   SITE_CHECK_TERMS holds the words, one per line, matched case-insensitively as whole words or
 *   phrases; a line written /like this/ is a regular expression. Without it the check fails.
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
  const endSignature = 0x06_05_4b_50;
  let endOffset = -1;
  for (let offset = archive.length - 22; offset >= Math.max(0, archive.length - 65_557); offset--) {
    if (archive.readUInt32LE(offset) === endSignature) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset === -1) {
    throw new Error('no end of central directory');
  }
  const entryCount = archive.readUInt16LE(endOffset + 10);
  let offset = archive.readUInt32LE(endOffset + 16);
  const entries: SiteFile[] = [];
  for (let index = 0; index < entryCount; index++) {
    if (archive.readUInt32LE(offset) !== 0x02_01_4b_50) {
      throw new Error('broken central directory');
    }
    const method = archive.readUInt16LE(offset + 10);
    const compressedSize = archive.readUInt32LE(offset + 20);
    const nameLength = archive.readUInt16LE(offset + 28);
    const extraLength = archive.readUInt16LE(offset + 30);
    const commentLength = archive.readUInt16LE(offset + 32);
    const localOffset = archive.readUInt32LE(offset + 42);
    const name = archive.toString('utf8', offset + 46, offset + 46 + nameLength);
    if (compressedSize === 0xff_ff_ff_ff || localOffset === 0xff_ff_ff_ff) {
      throw new Error(`${name}: zip64 entries are not read`);
    }
    const dataStart = localOffset + 30 + archive.readUInt16LE(localOffset + 26) + archive.readUInt16LE(localOffset + 28);
    const data = archive.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) {
      entries.push({ name, content: data });
    } else if (method === 8) {
      entries.push({ name, content: inflateRawSync(data) });
    } else {
      throw new Error(`${name}: compression method ${String(method)} is not read`);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Checks the given files for secret values and words. Pure: the caller reads the files. */
export function checkSiteFiles(files: readonly SiteFile[], secretValues: readonly string[], terms: readonly string[]): SiteCheckResult {
  const secrets = secretValues.filter((value) => value.length >= shortestSecret).map((value) => secretForms(value));
  const patterns = terms.map((term) => termPattern(term));
  const hits: string[] = [];
  const unreadable: string[] = [];
  let textFilesChecked = 0;
  let archiveEntriesChecked = 0;
  let binaryFilesSkipped = 0;

  const checkText = (where: string, text: string): void => {
    const lowerText = text.toLowerCase();
    secrets.forEach((forms, index) => {
      if (forms.some((form) => lowerText.includes(form))) {
        hits.push(`secret value ${String(index + 1)} in ${where}`);
      }
    });
    patterns.forEach((pattern, index) => {
      if (pattern.test(text)) {
        hits.push(`word ${String(index + 1)} in ${where}`);
      }
    });
  };

  const checkArchive = (where: string, archive: Buffer): void => {
    try {
      for (const entry of readZipEntries(archive)) {
        if (looksBinary(entry.content)) {
          binaryFilesSkipped++;
          continue;
        }
        checkText(`${where}:${entry.name}`, entry.content.toString('utf8'));
        archiveEntriesChecked++;
      }
    } catch (error: unknown) {
      unreadable.push(`${where} (${error instanceof Error ? error.message : 'unknown reason'})`);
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
    let embeddedIndex = 0;
    for (const match of fileText.matchAll(embeddedArchivePattern)) {
      embeddedIndex++;
      checkArchive(`${file.name} (embedded archive ${String(embeddedIndex)})`, Buffer.from(match[1] ?? '', 'base64'));
    }
  }
  return { hits, textFilesChecked, archiveEntriesChecked, binaryFilesSkipped, unreadable };
}

function readFolder(folder: string, base = folder): SiteFile[] {
  return readdirSync(folder).flatMap((entry) => {
    const full = path.join(folder, entry);
    return statSync(full).isDirectory() ? readFolder(full, base) : [{ name: path.relative(base, full), content: readFileSync(full) }];
  });
}

function main(): number {
  const [folder, ...secretNames] = process.argv.slice(2);
  if (folder === undefined) {
    console.error('Usage: node scripts/check-site-for-secrets.ts <site folder> <names of secret variables...>');
    return 2;
  }
  const termsText = process.env['SITE_CHECK_TERMS'];
  if (termsText === undefined || termsText.trim() === '') {
    console.error('SITE_CHECK_TERMS is not set, so the site cannot be checked. It is not published.');
    return 1;
  }
  const terms = termsText.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
  const secretValues = secretNames.map((name) => process.env[name] ?? '').filter((value) => value !== '');
  const result = checkSiteFiles(readFolder(folder), secretValues, terms);
  console.log(
    `Checked ${String(result.textFilesChecked)} text files and ${String(result.archiveEntriesChecked)} archive entries ` +
      `for ${String(secretValues.length)} secret values and ${String(terms.length)} words; ${String(result.binaryFilesSkipped)} binary files skipped.`,
  );
  for (const hit of result.hits) {
    console.error(`Found: ${hit}`);
  }
  for (const item of result.unreadable) {
    console.error(`Could not read: ${item}`);
  }
  if (result.hits.length > 0 || result.unreadable.length > 0) {
    console.error('The site is not published.');
    return 1;
  }
  console.log('No secret value and no listed word found.');
  return 0;
}

if (import.meta.main) {
  process.exitCode = main();
}
