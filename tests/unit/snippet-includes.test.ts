import { describe, expect, test } from 'vitest';

import { findSnippetIncludes, shownCodeLines } from '../../src/guide/snippet-includes';

const madeUpSample = [
  "import { test } from '@playwright/test';",
  '',
  '// #region open',
  "  await page.goto('/');",
  '',
  '  // #region inner',
  "  await page.getByRole('link').click();",
  '  // #endregion inner',
  '// #endregion open',
  '// #region never-closed',
  'const left = 1;',
].join('\n');

describe('the guide snippet includes', () => {
  test('are found with and without a region and line highlights, and other lines are ignored', () => {
    const pageMarkdown = [
      '# Waiting',
      '<<< ../../tests/guide/waiting.spec.ts#actions-wait',
      'Text that mentions <<< in the middle.',
      '  <<< ../../src/pages/login-page.ts{3}  ',
      '<<< ./a.ts#with-lines{1,2}',
    ].join('\r\n');
    expect(findSnippetIncludes(pageMarkdown)).toEqual([
      { filePath: '../../tests/guide/waiting.spec.ts', regionName: 'actions-wait' },
      { filePath: '../../src/pages/login-page.ts', regionName: undefined },
      { filePath: './a.ts', regionName: 'with-lines' },
    ]);
  });

  test('show a region without its markers, blank lines or indentation, inner regions included', () => {
    expect(shownCodeLines(madeUpSample, 'open')).toEqual(["await page.goto('/');", "await page.getByRole('link').click();"]);
  });

  test('show the whole file without region markers when no region is named', () => {
    expect(shownCodeLines(madeUpSample, undefined)).toEqual([
      "import { test } from '@playwright/test';",
      "await page.goto('/');",
      "await page.getByRole('link').click();",
      'const left = 1;',
    ]);
  });

  test('a missing or unclosed region is an error, never an empty sample', () => {
    expect(() => shownCodeLines(madeUpSample, 'absent')).toThrow('The region "absent" is not in the file.');
    expect(() => shownCodeLines(madeUpSample, 'never-closed')).toThrow('The region "never-closed" is never closed.');
  });
});
