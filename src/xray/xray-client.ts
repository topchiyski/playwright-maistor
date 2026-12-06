/**
 * A small client for Xray Cloud's REST interface, version 2: sign in, then import results as
 * JUnit XML or Cucumber JSON. Interface read at the source on 2026-12-06 (docs/decisions/0008).
 *
 * It uses Node.js's own fetch, never a Playwright request context, so the client secret and the token
 * are never recorded in a trace. Error messages name the call and the status, never a secret.
 */
import { authenticationBody } from './wire/xray-wire';

export type FetchFunction = (address: string, requestOptions: RequestInit) => Promise<Response>;

export interface XrayImportResult {
  readonly id: string;
  readonly key: string;
  readonly self: string;
}

export interface JunitImportOptions {
  readonly projectKey: string;
  readonly testPlanKey?: string | undefined;
  readonly testExecutionKey?: string | undefined;
  readonly revision?: string | undefined;
}

const excerptLength = 200;

function excerpt(text: string): string {
  return text.trim().replaceAll(/\s+/g, ' ').slice(0, excerptLength);
}

function readImportResult(value: unknown, call: string): XrayImportResult {
  if (typeof value === 'object' && value !== null) {
    const { id, key, self } = value as Record<string, unknown>;
    if (typeof id === 'string' && typeof key === 'string' && typeof self === 'string') {
      return { id, key, self };
    }
  }
  throw new Error(`${call}: the answer has no id, key and self.`);
}

export class XrayClient {
  readonly #baseAddress: URL;
  readonly #fetchFunction: FetchFunction;

  public constructor(baseAddress: URL, fetchFunction: FetchFunction = (address, requestOptions) => fetch(address, requestOptions)) {
    this.#baseAddress = baseAddress;
    this.#fetchFunction = fetchFunction;
  }

  /** Signs in with the API key's client id and secret; the answer is the token as a JSON string. */
  public async authenticate(clientId: string, clientSecret: string): Promise<string> {
    const text = await this.#post('Sign in', '/api/v2/authenticate', 'application/json', JSON.stringify(authenticationBody(clientId, clientSecret)));
    let token: unknown;
    try {
      token = JSON.parse(text);
    } catch {
      throw new Error('Sign in: the answer is not JSON.');
    }
    if (typeof token !== 'string' || token === '') {
      throw new Error('Sign in: the answer is not a token.');
    }
    return token;
  }

  /** Imports JUnit XML; a new test execution is created unless a test execution key is given. */
  public async importJunit(token: string, xml: string, options: JunitImportOptions): Promise<XrayImportResult> {
    const query = new URLSearchParams({ projectKey: options.projectKey });
    if (options.testExecutionKey !== undefined) {
      query.set('testExecKey', options.testExecutionKey);
    }
    if (options.testPlanKey !== undefined) {
      query.set('testPlanKey', options.testPlanKey);
    }
    if (options.revision !== undefined) {
      query.set('revision', options.revision);
    }
    const text = await this.#post('JUnit import', `/api/v2/import/execution/junit?${query.toString()}`, 'text/xml', xml, token);
    return readImportResult(JSON.parse(text) as unknown, 'JUnit import');
  }

  /** Imports Cucumber JSON; scenarios link to Xray tests through their tags. */
  public async importCucumber(token: string, cucumberJson: string): Promise<XrayImportResult> {
    const text = await this.#post('Cucumber import', '/api/v2/import/execution/cucumber', 'application/json', cucumberJson, token);
    return readImportResult(JSON.parse(text) as unknown, 'Cucumber import');
  }

  async #post(call: string, pathAndQuery: string, contentType: string, body: string, token?: string): Promise<string> {
    const address = new URL(pathAndQuery, this.#baseAddress);
    const headers: Record<string, string> = { 'content-type': contentType, accept: 'application/json' };
    if (token !== undefined) {
      headers['authorization'] = `Bearer ${token}`;
    }
    const response = await this.#fetchFunction(address.toString(), { method: 'POST', headers, body });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`${call} failed with status ${String(response.status)}: ${excerpt(text)}`);
    }
    return text;
  }
}
