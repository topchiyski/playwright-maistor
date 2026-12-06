import { deflateRawSync } from 'node:zlib';

import { describe, expect, test } from 'vitest';

import { checkSiteFiles, readZipEntries, termPattern, type SiteFile } from '../../scripts/check-site-for-secrets';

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
    const data = deflateRawSync(Buffer.from(entry.text));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04_03_4b_50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(entry.text.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02_01_4b_50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(entry.text.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    localParts.push(local, name, data);
    centralParts.push(central, name);
    offset += 30 + name.length + data.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06_05_4b_50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

const text = (name: string, content: string): SiteFile => ({ name, content: Buffer.from(content) });

describe('the site check', () => {
  test('finds a made-up secret planted in a result file, and never prints it', () => {
    const result = checkSiteFiles(
      [text('index.html', '<p>clean</p>'), text('custom/metrics.json', `{"error": "sign in failed for ${madeUpSecret}"}`)],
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
    const result = checkSiteFiles([text('standard/index.html', page)], [madeUpSecret], []);
    expect(result.hits).toEqual(['secret value 1 in standard/index.html (embedded archive 1):report.json']);
  });

  test('finds listed words as whole words, case-insensitively', () => {
    const files = [text('a.html', 'Built by the Example Team. A teamwork tool.'), text('b.html', 'see ticket ABC-12')];
    const result = checkSiteFiles(files, [], ['example team', 'work', String.raw`/\bABC-\d+\b/`]);
    expect(result.hits).toEqual(['word 1 in a.html', 'word 3 in b.html']);
  });

  test('skips binary files and short values, and passes a clean site', () => {
    const image = { name: 'shot.png', content: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]) };
    const result = checkSiteFiles([image, text('index.html', 'abc')], ['abc'], ['nothing here']);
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
