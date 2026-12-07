/**
 * GitHub Pages refuses a site over 1 GB, and one failed test's trace can be hundreds of megabytes. The
 * site build adds up the site; past the limit below, it leaves the standard report's trace archives out
 * of the published copy. The run's own download on GitHub Actions keeps them. See docs/decisions/0007.
 */

/** The most the published site may weigh: 900 MB, a margin under GitHub Pages' 1 GB. */
export const siteSizeLimitBytes = 900 * 1024 * 1024;

export interface SizedFile {
  /** The file's path inside the site, with forward slashes, for example `standard/data/abc.zip`. */
  readonly sitePath: string;
  readonly sizeBytes: number;
}

export interface TracePlan {
  readonly siteBytes: number;
  /** The trace archives to leave out of the site; empty when the site fits as it is. */
  readonly tracesToLeaveOut: readonly string[];
  /** The site's size once those archives are left out. */
  readonly siteBytesAfter: number;
}

/** A trace archive of the standard report: a zip file in its data folder. */
export function isTraceArchive(sitePath: string): boolean {
  return sitePath.startsWith('standard/data/') && sitePath.endsWith('.zip');
}

function totalBytes(files: readonly SizedFile[]): number {
  return files.reduce((total, file) => total + file.sizeBytes, 0);
}

/** Keeps every trace when the site fits under the limit, and leaves all of them out when it does not. */
export function planTraces(files: readonly SizedFile[], limitBytes: number = siteSizeLimitBytes): TracePlan {
  const siteBytes = totalBytes(files);
  if (siteBytes <= limitBytes) {
    return { siteBytes, tracesToLeaveOut: [], siteBytesAfter: siteBytes };
  }
  const traces = files.filter((file) => isTraceArchive(file.sitePath));
  return { siteBytes, tracesToLeaveOut: traces.map((trace) => trace.sitePath), siteBytesAfter: siteBytes - totalBytes(traces) };
}
