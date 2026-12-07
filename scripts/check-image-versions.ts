/**
 * Checks that the container image matches the project. The Playwright version in the Dockerfile's base
 * image tag must equal the one in package.json and in the lock file, because a mismatch leaves Playwright
 * unable to find its browsers. The Node.js version the Dockerfile installs must equal .nvmrc, because
 * npm ci refuses any other release. Runs in the push checks; see docs/decisions/0018.
 *
 * Run: node scripts/check-image-versions.ts   (from the repository root)
 * Built only on Node.js itself.
 */
import { readFileSync } from 'node:fs';

/** The text of each file that names a version. */
export interface ProjectFileContents {
  readonly dockerfile: string;
  readonly packageJson: string;
  readonly packageLock: string;
  readonly nodeVersionFile: string;
}

export interface VersionReading {
  readonly place: string;
  readonly version: string | undefined;
}

const baseImagePattern = /^FROM\s+mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-[a-z]+(?:@sha256:[\da-f]{64})?\s*$/m;
const nodeVersionPattern = /^ARG\s+NODE_VERSION=(\d+\.\d+\.\d+)\s*$/m;

/** Follows the keys into parsed JSON and returns the string found there, if any. */
function readNestedString(parsedJson: unknown, keys: readonly string[]): string | undefined {
  let current: unknown = parsedJson;
  for (const key of keys) {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === 'string' ? current : undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** Every place that names the Playwright version. */
export function readPlaywrightVersions(fileContents: ProjectFileContents): VersionReading[] {
  const packageJson = parseJson(fileContents.packageJson);
  const packageLock = parseJson(fileContents.packageLock);
  return [
    { place: 'Dockerfile base image tag', version: baseImagePattern.exec(fileContents.dockerfile)?.[1] },
    { place: 'package.json @playwright/test', version: readNestedString(packageJson, ['devDependencies', '@playwright/test']) },
    {
      place: 'package-lock.json @playwright/test',
      version: readNestedString(packageLock, ['packages', 'node_modules/@playwright/test', 'version']),
    },
    { place: 'package-lock.json playwright', version: readNestedString(packageLock, ['packages', 'node_modules/playwright', 'version']) },
    {
      place: 'package-lock.json playwright-core',
      version: readNestedString(packageLock, ['packages', 'node_modules/playwright-core', 'version']),
    },
  ];
}

/** Every place that names the Node.js version. */
export function readNodeVersions(fileContents: ProjectFileContents): VersionReading[] {
  return [
    { place: 'Dockerfile NODE_VERSION', version: nodeVersionPattern.exec(fileContents.dockerfile)?.[1] },
    { place: '.nvmrc', version: /^(\d+\.\d+\.\d+)\s*$/.exec(fileContents.nodeVersionFile)?.[1] },
  ];
}

/** One plain sentence per problem: a place with no version, or places that disagree. Empty when all agree. */
export function findVersionProblems(toolName: string, readings: readonly VersionReading[]): string[] {
  const problems = readings
    .filter((reading) => reading.version === undefined)
    .map((reading) => `${toolName}: no version found in ${reading.place}.`);
  const versions = new Set(readings.flatMap((reading) => (reading.version === undefined ? [] : [reading.version])));
  if (versions.size > 1) {
    const versionsByPlace = readings
      .filter((reading) => reading.version !== undefined)
      .map((reading) => `${reading.place} ${String(reading.version)}`)
      .join(', ');
    problems.push(`${toolName} versions disagree: ${versionsByPlace}.`);
  }
  return problems;
}

export function checkImageVersions(fileContents: ProjectFileContents): string[] {
  return [
    ...findVersionProblems('Playwright', readPlaywrightVersions(fileContents)),
    ...findVersionProblems('Node.js', readNodeVersions(fileContents)),
  ];
}

function main(): number {
  const fileContents: ProjectFileContents = {
    dockerfile: readFileSync('Dockerfile', 'utf8'),
    packageJson: readFileSync('package.json', 'utf8'),
    packageLock: readFileSync('package-lock.json', 'utf8'),
    nodeVersionFile: readFileSync('.nvmrc', 'utf8'),
  };
  const problems = checkImageVersions(fileContents);
  for (const problem of problems) {
    console.error(problem);
  }
  if (problems.length > 0) {
    console.error('The container image does not match the project. Update the Dockerfile with the version change.');
    return 1;
  }
  const playwrightVersion = readPlaywrightVersions(fileContents)[0]?.version ?? '';
  const nodeVersion = readNodeVersions(fileContents)[0]?.version ?? '';
  console.log(`The image matches the project: Playwright ${playwrightVersion}, Node.js ${nodeVersion}.`);
  return 0;
}

if (import.meta.main) {
  process.exitCode = main();
}
