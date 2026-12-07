/**
 * The migration guide includes its Playwright samples from test files with VitePress's `<<<` lines
 * (guide/, docs/decisions/0019). These functions find those lines and read the lines each one shows, so a
 * check can prove that every built page shows exactly the code that ran.
 */

export interface SnippetInclude {
  /** The included file, as written in the page: relative to the page's own folder. */
  readonly filePath: string;
  /** The region's name after `#`, or undefined for the whole file. */
  readonly regionName: string | undefined;
}

const includeLinePattern = /^<<<\s+(\S+?)(?:#([\w-]+))?(?:\{[^}]*\})?\s*$/;

/** Every `<<< path#region` line in a page's Markdown, in order. */
export function findSnippetIncludes(markdownText: string): SnippetInclude[] {
  return markdownText.split(/\r?\n/).flatMap((line) => {
    const match = includeLinePattern.exec(line.trim());
    return match?.[1] === undefined ? [] : [{ filePath: match[1], regionName: match[2] }];
  });
}

const regionMarkerPattern = /^\s*\/\/\s*#(?:end)?region\b/;

/**
 * The code lines an include shows, trimmed and without blank lines or region markers: the whole file, or
 * the lines between `// #region name` and `// #endregion name`. Throws when the region is missing or never
 * closed, because the page would then show nothing.
 */
export function shownCodeLines(sourceText: string, regionName: string | undefined): string[] {
  const lines = sourceText.split(/\r?\n/);
  let selectedLines = lines;
  if (regionName !== undefined) {
    const startIndex = lines.findIndex((line) => line.trim() === `// #region ${regionName}`);
    const endIndex = lines.findIndex((line) => line.trim() === `// #endregion ${regionName}`);
    if (startIndex === -1) {
      throw new Error(`The region "${regionName}" is not in the file.`);
    }
    if (endIndex <= startIndex) {
      throw new Error(`The region "${regionName}" is never closed.`);
    }
    selectedLines = lines.slice(startIndex + 1, endIndex);
  }
  return selectedLines.map((line) => line.trim()).filter((line) => line !== '' && !regionMarkerPattern.test(line));
}
