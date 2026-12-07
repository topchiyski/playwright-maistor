import { describe, expect, test } from 'vitest';

import { isTraceArchive, planTraces, siteSizeLimitBytes, type SizedFile } from '../../../src/report/site-size';

const megabytes = (count: number): number => count * 1024 * 1024;

const sizedFile = (sitePath: string, sizeInMegabytes: number): SizedFile => ({ sitePath, sizeBytes: megabytes(sizeInMegabytes) });

describe('the site size guard', () => {
  test('the limit is 900 MB, under GitHub Pages limit of 1 GB', () => {
    expect(siteSizeLimitBytes).toBe(943_718_400);
  });

  test('a trace archive is a zip file in the standard report data folder, and nothing else', () => {
    expect(isTraceArchive('standard/data/86c4cf85.zip')).toBe(true);
    expect(isTraceArchive('standard/data/89b1578e.webm')).toBe(false);
    expect(isTraceArchive('standard/data/9585b8a2.md')).toBe(false);
    expect(isTraceArchive('standard/trace/index.html')).toBe(false);
    expect(isTraceArchive('mutation/data/report.zip')).toBe(false);
    expect(isTraceArchive('data/standard/data/a.zip')).toBe(false);
  });

  test('a site under the limit keeps every trace', () => {
    const files = [sizedFile('index.html', 1), sizedFile('standard/data/a.zip', 400), sizedFile('standard/data/b.zip', 400)];

    expect(planTraces(files)).toEqual({ siteBytes: megabytes(801), tracesToLeaveOut: [], siteBytesAfter: megabytes(801) });
  });

  test('a site exactly at the limit keeps every trace', () => {
    const files = [sizedFile('standard/index.html', 100), sizedFile('standard/data/a.zip', 800)];

    expect(planTraces(files).tracesToLeaveOut).toEqual([]);
  });

  test('a site over the limit leaves every trace out, and only the traces', () => {
    const files = [
      sizedFile('index.html', 1),
      sizedFile('standard/data/a.zip', 426),
      sizedFile('standard/data/shot.png', 2),
      sizedFile('standard/data/b.zip', 426),
      sizedFile('custom/index.html', 1),
    ];

    expect(planTraces(files, megabytes(855))).toEqual({
      siteBytes: megabytes(856),
      tracesToLeaveOut: ['standard/data/a.zip', 'standard/data/b.zip'],
      siteBytesAfter: megabytes(4),
    });
    expect(planTraces(files, megabytes(856)).tracesToLeaveOut).toEqual([]);
    expect(planTraces(files).tracesToLeaveOut).toEqual([]);
    expect(planTraces([...files, sizedFile('standard/data/c.zip', 426)]).tracesToLeaveOut).toHaveLength(3);
  });

  test('an empty site weighs nothing and leaves nothing out', () => {
    expect(planTraces([])).toEqual({ siteBytes: 0, tracesToLeaveOut: [], siteBytesAfter: 0 });
  });
});
