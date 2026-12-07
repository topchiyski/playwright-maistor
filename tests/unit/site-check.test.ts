import { deflateRawSync } from 'node:zlib';

import { describe, expect, test } from 'vitest';

import { checkSiteFiles, readCheckRequest, readZipEntries, termPattern, type SiteFile } from '../../scripts/check-site-for-secrets';

// Every value here is made up for this test. None is a real secret.
const madeUpSecret = 'made-up-secret-7Qx2';
const madeUpEmail = 'made.up.admin@example.com';

/** A small zip archive with deflated entries, the way trace archives are written. */
function madeUpZip(entries: readonly { name: string; text: string }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const compressedContent = deflateRawSync(Buffer.from(entry.text));
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04_03_4b_50, 0);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt32LE(compressedContent.length, 18);
    localHeader.writeUInt32LE(entry.text.length, 22);
    localHeader.writeUInt16LE(name.length, 26);
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02_01_4b_50, 0);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt32LE(compressedContent.length, 20);
    centralHeader.writeUInt32LE(entry.text.length, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt32LE(offset, 42);
    localParts.push(localHeader, name, compressedContent);
    centralParts.push(centralHeader, name);
    offset += 30 + name.length + compressedContent.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const endOfCentralDirectory = Buffer.alloc(22);
  endOfCentralDirectory.writeUInt32LE(0x06_05_4b_50, 0);
  endOfCentralDirectory.writeUInt16LE(entries.length, 8);
  endOfCentralDirectory.writeUInt16LE(entries.length, 10);
  endOfCentralDirectory.writeUInt32LE(centralDirectory.length, 12);
  endOfCentralDirectory.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, endOfCentralDirectory]);
}

const textFile = (name: string, content: string): SiteFile => ({ name, content: Buffer.from(content) });

describe('the site check', () => {
  test('finds a made-up secret planted in a result file, and never prints it', () => {
    const result = checkSiteFiles(
      [textFile('index.html', '<p>clean</p>'), textFile('custom/metrics.json', `{"error": "sign in failed for ${madeUpSecret}"}`)],
      [madeUpSecret],
      [],
    );
    expect(result.hits).toEqual(['secret value 1 in custom/metrics.json']);
    expect(result.hits.join(' ')).not.toContain(madeUpSecret);
  });

  test('finds a secret inside a trace archive, and in its address form', () => {
    const archive = madeUpZip([
      { name: 'trace.trace', text: '{"type":"before"}' },
      { name: 'trace.network', text: `GET /users?email=${encodeURIComponent(madeUpEmail)}` },
    ]);
    const result = checkSiteFiles([{ name: 'standard/data/abc.zip', content: archive }], [madeUpEmail], []);
    expect(result.hits).toEqual(['secret value 1 in standard/data/abc.zip:trace.network']);
    expect(result.archiveEntriesChecked).toBe(2);
  });

  test('finds a secret in an archive embedded in a page, as the standard report keeps its data', () => {
    const archive = madeUpZip([{ name: 'report.json', text: `{"errors": ["${madeUpSecret}"]}` }]).toString('base64');
    const page = `<script>window.playwrightReportBase64 = "data:application/zip;base64,${archive}";</script>`;
    const result = checkSiteFiles([textFile('standard/index.html', page)], [madeUpSecret], []);
    expect(result.hits).toEqual(['secret value 1 in standard/index.html (embedded archive 1):report.json']);
  });

  test('finds listed words as whole words, case-insensitively', () => {
    const files = [textFile('a.html', 'Built by the Example Team. A teamwork tool.'), textFile('b.html', 'see ticket ABC-12')];
    const result = checkSiteFiles(files, [], ['example team', 'work', String.raw`/\bABC-\d+\b/`]);
    expect(result.hits).toEqual(['word 1 in a.html', 'word 3 in b.html']);
  });

  test('skips binary files and short values, and passes a clean site', () => {
    const image = { name: 'shot.png', content: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]) };
    const result = checkSiteFiles([image, textFile('index.html', 'abc')], ['abc'], ['nothing here']);
    expect(result).toEqual({ hits: [], textFilesChecked: 1, archiveEntriesChecked: 0, binaryFilesSkipped: 1, unreadable: [] });
  });

  test('fails closed on an archive it cannot read', () => {
    const result = checkSiteFiles([{ name: 'broken.zip', content: Buffer.from('not a zip archive at all, just text') }], [], []);
    expect(result.unreadable).toEqual(['broken.zip (no end of central directory)']);
  });

  test('reads stored and deflated zip entries', () => {
    expect(readZipEntries(madeUpZip([{ name: 'a.txt', text: 'hello' }])).map((entry) => entry.content.toString())).toEqual(['hello']);
  });

  test('a word that ends in a backslash still matches before more text', () => {
    expect(termPattern('FOLDER\\').test(String.raw`C:\FOLDER\inner`)).toBe(true);
  });
});

describe('what the site check is asked to do', () => {
  const madeUpEnvironment = { TOOLSHOP_ADMIN_PASSWORD: madeUpSecret, XRAY_CLIENT_SECRET: '', SITE_CHECK_TERMS: 'example team\n\n  /\\bABC-\\d+\\b/  \n' };

  test('a full check reads the folder, the set secret values and every word line', () => {
    expect(readCheckRequest(['site', 'TOOLSHOP_ADMIN_PASSWORD', 'XRAY_CLIENT_SECRET'], madeUpEnvironment)).toEqual({
      kind: 'ready',
      folder: 'site',
      secretValues: [madeUpSecret],
      terms: ['example team', String.raw`/\bABC-\d+\b/`],
      secretValuesOnly: false,
    });
  });

  test('a full check refuses without the word list', () => {
    expect(readCheckRequest(['site', 'TOOLSHOP_ADMIN_PASSWORD'], { TOOLSHOP_ADMIN_PASSWORD: madeUpSecret })).toEqual({
      kind: 'refused',
      message: 'SITE_CHECK_TERMS is not set, so the site cannot be checked. It is not published.',
      exitCode: 1,
    });
  });

  test('secret values only leaves the words out, needs no word list, and the flag may come anywhere', () => {
    expect(readCheckRequest(['third-party', '--secret-values-only', 'TOOLSHOP_ADMIN_PASSWORD'], { TOOLSHOP_ADMIN_PASSWORD: madeUpSecret })).toEqual({
      kind: 'ready',
      folder: 'third-party',
      secretValues: [madeUpSecret],
      terms: [],
      secretValuesOnly: true,
    });
  });

  test('secret values only refuses when no secret value is set, because it would check nothing', () => {
    expect(readCheckRequest(['--secret-values-only', 'third-party', 'XRAY_CLIENT_SECRET'], madeUpEnvironment)).toEqual({
      kind: 'refused',
      message: 'No secret value is set, so a check for secret values only would check nothing.',
      exitCode: 1,
    });
  });

  test('secret values only still finds a planted secret, and passes listed words', () => {
    const files = [textFile('node_modules/some-package/README.md', `Teams use this. ${madeUpSecret}`)];
    const request = readCheckRequest(['--secret-values-only', 'third-party', 'TOOLSHOP_ADMIN_PASSWORD'], madeUpEnvironment);
    expect(request.kind).toBe('ready');
    if (request.kind === 'ready') {
      expect(checkSiteFiles(files, request.secretValues, request.terms).hits).toEqual(['secret value 1 in node_modules/some-package/README.md']);
    }
  });

  test('without a folder it prints how to run it', () => {
    expect(readCheckRequest([], madeUpEnvironment)).toMatchObject({ kind: 'refused', exitCode: 2 });
  });
});
