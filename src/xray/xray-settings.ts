/**
 * The Xray upload's settings, read from environment variables (names in .env.example).
 * With no client id and no client secret the upload is off. Half a configuration is an error, so a
 * typo never turns into a silent skip. See docs/xray.md and docs/decisions/0012.
 */

export interface XraySettings {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly projectKey: string;
  readonly testPlanKey: string | undefined;
  readonly testExecutionKey: string | undefined;
  readonly revision: string | undefined;
  readonly importCucumber: boolean;
  readonly baseAddress: URL;
}

export type XraySettingsResult = { readonly kind: 'off'; readonly reason: string } | { readonly kind: 'on'; readonly settings: XraySettings };

export const defaultXrayAddress = 'https://xray.cloud.getxray.app';

const projectKeyPattern = /^[A-Z][A-Z0-9_]*$/;
const issueKeyPattern = /^[A-Z][A-Z0-9_]*-\d+$/;
const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);

type Environment = Readonly<Record<string, string | undefined>>;

function valueOf(environment: Environment, name: string): string | undefined {
  const value = environment[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

function optionalKey(environment: Environment, name: string, pattern: RegExp, problems: string[]): string | undefined {
  const value = valueOf(environment, name);
  if (value !== undefined && !pattern.test(value)) {
    problems.push(`${name} must look like ${pattern === issueKeyPattern ? 'PROJ-123' : 'PROJ'}`);
  }
  return value;
}

/** The service address: Xray Cloud by default; another address must use https, except a local one for tests. */
function readBaseAddress(environment: Environment, problems: string[]): URL {
  const value = valueOf(environment, 'XRAY_BASE_URL') ?? defaultXrayAddress;
  let address: URL;
  try {
    address = new URL(value);
  } catch {
    problems.push('XRAY_BASE_URL is not an address');
    return new URL(defaultXrayAddress);
  }
  if (address.protocol !== 'https:' && !(address.protocol === 'http:' && localHosts.has(address.hostname))) {
    problems.push('XRAY_BASE_URL must use https');
  }
  return address;
}

export function readXraySettings(environment: Environment): XraySettingsResult {
  const clientId = valueOf(environment, 'XRAY_CLIENT_ID');
  const clientSecret = valueOf(environment, 'XRAY_CLIENT_SECRET');
  if (clientId === undefined && clientSecret === undefined) {
    return { kind: 'off', reason: 'XRAY_CLIENT_ID and XRAY_CLIENT_SECRET are not set' };
  }
  const problems: string[] = [];
  if (clientId === undefined) {
    problems.push('XRAY_CLIENT_ID is missing');
  }
  if (clientSecret === undefined) {
    problems.push('XRAY_CLIENT_SECRET is missing');
  }
  const projectKey = valueOf(environment, 'XRAY_PROJECT_KEY');
  if (projectKey === undefined) {
    problems.push('XRAY_PROJECT_KEY is missing');
  } else if (!projectKeyPattern.test(projectKey)) {
    problems.push('XRAY_PROJECT_KEY must look like PROJ');
  }
  const testPlanKey = optionalKey(environment, 'XRAY_TEST_PLAN_KEY', issueKeyPattern, problems);
  const testExecutionKey = optionalKey(environment, 'XRAY_TEST_EXECUTION_KEY', issueKeyPattern, problems);
  const importCucumberValue = valueOf(environment, 'XRAY_IMPORT_CUCUMBER') ?? 'false';
  if (importCucumberValue !== 'true' && importCucumberValue !== 'false') {
    problems.push('XRAY_IMPORT_CUCUMBER must be true or false');
  }
  const baseAddress = readBaseAddress(environment, problems);
  if (problems.length > 0 || clientId === undefined || clientSecret === undefined || projectKey === undefined) {
    throw new Error(`The Xray settings are incomplete: ${problems.join('; ')}.`);
  }
  return {
    kind: 'on',
    settings: {
      clientId,
      clientSecret,
      projectKey,
      testPlanKey,
      testExecutionKey,
      revision: valueOf(environment, 'XRAY_REVISION'),
      importCucumber: importCucumberValue === 'true',
      baseAddress,
    },
  };
}
