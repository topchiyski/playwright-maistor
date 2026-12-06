import type { XrayClient } from './xray-client';
import type { XraySettings } from './xray-settings';

/** The result files the run writes (playwright.config.ts). */
export const resultFiles = {
  junit: 'test-results/junit.xml',
  cucumber: 'test-results/cucumber.json',
} as const;

export interface UploadDependencies {
  readonly client: XrayClient;
  /** Reads a result file; undefined when it does not exist. */
  readonly readResultFile: (filePath: string) => string | undefined;
  readonly log: (line: string) => void;
}

/**
 * Signs in once, imports the whole run as JUnit XML, and the business flows as Cucumber JSON when
 * asked. Returns the keys of the test executions Xray created or updated.
 */
export async function uploadRunResults(settings: XraySettings, dependencies: UploadDependencies): Promise<string[]> {
  const { client, readResultFile, log } = dependencies;
  const junit = readResultFile(resultFiles.junit);
  if (junit === undefined) {
    throw new Error(`${resultFiles.junit} is missing: run the tests before the upload.`);
  }
  const token = await client.authenticate(settings.clientId, settings.clientSecret);
  const keys: string[] = [];

  const junitResult = await client.importJunit(token, junit, settings);
  log(`Xray: JUnit results imported into ${junitResult.key}.`);
  keys.push(junitResult.key);

  if (settings.importCucumber) {
    const cucumber = readResultFile(resultFiles.cucumber);
    if (cucumber === undefined) {
      throw new Error(`${resultFiles.cucumber} is missing, but XRAY_IMPORT_CUCUMBER is true.`);
    }
    const cucumberResult = await client.importCucumber(token, cucumber);
    log(`Xray: Cucumber results imported into ${cucumberResult.key}.`);
    keys.push(cucumberResult.key);
  }
  return keys;
}
