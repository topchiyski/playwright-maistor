import { readFileSync } from 'node:fs';

import { describe, expect, test } from 'vitest';

import { checkImageVersions, findVersionProblems, type ProjectFileContents } from '../../scripts/check-image-versions';

/** Made-up file contents where every version agrees, unless a test plants a different one. */
function madeUpFileContents(plantedVersions: {
  readonly imageTagPlaywrightVersion?: string;
  readonly packageJsonPlaywrightVersion?: string;
  readonly lockPlaywrightTestVersion?: string;
  readonly lockPlaywrightVersion?: string;
  readonly lockPlaywrightCoreVersion?: string;
  readonly dockerfileNodeVersion?: string;
  readonly nodeVersionFileVersion?: string;
}): ProjectFileContents {
  const imageTagPlaywrightVersion = plantedVersions.imageTagPlaywrightVersion ?? '1.65.2';
  return {
    dockerfile: [
      '# syntax=docker/dockerfile:1',
      `FROM mcr.microsoft.com/playwright:v${imageTagPlaywrightVersion}-resolute@sha256:${'a'.repeat(64)}`,
      `ARG NODE_VERSION=${plantedVersions.dockerfileNodeVersion ?? '26.14.0'}`,
      'CMD ["npm", "run", "test:sample"]',
    ].join('\n'),
    packageJson: JSON.stringify({ devDependencies: { '@playwright/test': plantedVersions.packageJsonPlaywrightVersion ?? '1.65.2' } }),
    packageLock: JSON.stringify({
      packages: {
        'node_modules/@playwright/test': { version: plantedVersions.lockPlaywrightTestVersion ?? '1.65.2' },
        'node_modules/playwright': { version: plantedVersions.lockPlaywrightVersion ?? '1.65.2' },
        'node_modules/playwright-core': { version: plantedVersions.lockPlaywrightCoreVersion ?? '1.65.2' },
      },
    }),
    nodeVersionFile: `${plantedVersions.nodeVersionFileVersion ?? '26.14.0'}\n`,
  };
}

describe('the image version check', () => {
  test('finds no problem when every place agrees', () => {
    expect(checkImageVersions(madeUpFileContents({}))).toEqual([]);
  });

  test('fails on a planted Playwright mismatch in the base image tag, naming every place', () => {
    const problems = checkImageVersions(madeUpFileContents({ imageTagPlaywrightVersion: '1.64.0' }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Playwright versions disagree');
    expect(problems[0]).toContain('Dockerfile base image tag 1.64.0');
    expect(problems[0]).toContain('package.json @playwright/test 1.65.2');
  });

  test('fails when the lock file holds another Playwright version than package.json', () => {
    const problems = checkImageVersions(madeUpFileContents({ lockPlaywrightCoreVersion: '1.66.0' }));
    expect(problems).toEqual([expect.stringContaining('package-lock.json playwright-core 1.66.0')]);
  });

  test('fails on a planted Node.js mismatch between the Dockerfile and .nvmrc', () => {
    const problems = checkImageVersions(madeUpFileContents({ dockerfileNodeVersion: '26.13.1' }));
    expect(problems).toEqual(['Node.js versions disagree: Dockerfile NODE_VERSION 26.13.1, .nvmrc 26.14.0.']);
  });

  test('fails when the Dockerfile has no pinned Playwright base image', () => {
    const fileContents = { ...madeUpFileContents({}), dockerfile: 'FROM mcr.microsoft.com/playwright:latest\nARG NODE_VERSION=26.14.0' };
    expect(checkImageVersions(fileContents)).toEqual(['Playwright: no version found in Dockerfile base image tag.']);
  });

  test('fails when the lock file is not JSON', () => {
    const fileContents = { ...madeUpFileContents({}), packageLock: 'not json' };
    expect(checkImageVersions(fileContents)).toEqual([
      'Playwright: no version found in package-lock.json @playwright/test.',
      'Playwright: no version found in package-lock.json playwright.',
      'Playwright: no version found in package-lock.json playwright-core.',
    ]);
  });

  test('reports a missing version without calling the others a disagreement', () => {
    expect(
      findVersionProblems('Node.js', [
        { place: '.nvmrc', version: undefined },
        { place: 'Dockerfile NODE_VERSION', version: '26.14.0' },
      ]),
    ).toEqual(['Node.js: no version found in .nvmrc.']);
  });

  test("the repository's own files agree", () => {
    const repositoryFileContents: ProjectFileContents = {
      dockerfile: readFileSync('Dockerfile', 'utf8'),
      packageJson: readFileSync('package.json', 'utf8'),
      packageLock: readFileSync('package-lock.json', 'utf8'),
      nodeVersionFile: readFileSync('.nvmrc', 'utf8'),
    };
    expect(checkImageVersions(repositoryFileContents)).toEqual([]);
  });
});
