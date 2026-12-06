import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { expect, test } from '../../src/fixtures/self-test-fixtures';
import { resultFiles, uploadRunResults } from '../../src/xray/upload-results';
import { XrayClient } from '../../src/xray/xray-client';
import type { XraySettings } from '../../src/xray/xray-settings';

// The Xray uploader against a fake Xray server on the local address. Every key, id and secret here
// is made up for this test. See docs/xray.md and docs/decisions/0012.

const madeUpClientId = 'made-up-client-id';
const madeUpClientSecret = 'made-up-client-secret-9Kq3';
const madeUpToken = 'made-up-token-4Fz8';

interface ReceivedRequest {
  readonly method: string;
  readonly path: string;
  readonly query: Record<string, string>;
  readonly contentType: string | undefined;
  readonly authorization: string | undefined;
  readonly body: string;
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** A fake Xray Cloud: the sign in and both imports, answering as the documented examples do. */
function startFakeXray(received: ReceivedRequest[]): Promise<{ server: Server; address: URL }> {
  const server = createServer((request, response) => {
    void readBody(request).then((body) => {
      const address = new URL(request.url ?? '/', 'http://127.0.0.1');
      received.push({
        method: request.method ?? '',
        path: address.pathname,
        query: Object.fromEntries(address.searchParams),
        contentType: request.headers['content-type'],
        authorization: request.headers.authorization,
        body,
      });
      const answer = (status: number, value: unknown): void => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(value));
      };
      if (address.pathname === '/api/v2/authenticate') {
        const credentials = JSON.parse(body) as Record<string, unknown>;
        if (credentials['client_id'] === madeUpClientId && credentials['client_secret'] === madeUpClientSecret) {
          answer(200, madeUpToken);
        } else {
          answer(401, { error: 'Authentication failed. Invalid client credentials!' });
        }
        return;
      }
      if (request.headers.authorization !== `Bearer ${madeUpToken}`) {
        answer(401, { error: 'Unauthorized' });
        return;
      }
      if (address.pathname === '/api/v2/import/execution/junit') {
        answer(200, { id: '10001', key: 'DEMO-101', self: 'https://example.atlassian.net/rest/api/2/issue/10001' });
      } else if (address.pathname === '/api/v2/import/execution/cucumber') {
        answer(200, { id: '10002', key: 'DEMO-102', self: 'https://example.atlassian.net/rest/api/2/issue/10002' });
      } else {
        answer(404, { error: 'Not found' });
      }
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({ server, address: new URL(`http://127.0.0.1:${String(port)}`) });
    });
  });
}

const madeUpJunit = '<?xml version="1.0"?><testsuites><testsuite name="shop" tests="1"><testcase name="home page"/></testsuite></testsuites>';
const madeUpCucumber = '[{"name":"Finding a product","elements":[]}]';

function settingsFor(baseAddress: URL, overrides: Partial<XraySettings> = {}): XraySettings {
  return {
    clientId: madeUpClientId,
    clientSecret: madeUpClientSecret,
    projectKey: 'DEMO',
    testPlanKey: 'DEMO-7',
    testExecutionKey: undefined,
    revision: 'abc1234',
    importCucumber: true,
    baseAddress,
    ...overrides,
  };
}

test.describe('the Xray upload', { tag: '@xray' }, () => {
  const received: ReceivedRequest[] = [];
  let fake: { server: Server; address: URL };

  test.beforeAll(async () => {
    fake = await startFakeXray(received);
  });

  test.afterAll(() => {
    fake.server.close();
  });

  test.beforeEach(() => {
    received.length = 0;
  });

  test('signs in once, then imports JUnit XML and Cucumber JSON with the token', async () => {
    const lines: string[] = [];
    const files: Record<string, string> = { [resultFiles.junit]: madeUpJunit, [resultFiles.cucumber]: madeUpCucumber };

    const keys = await uploadRunResults(settingsFor(fake.address), {
      client: new XrayClient(fake.address),
      readResultFile: (filePath) => files[filePath],
      log: (line) => lines.push(line),
    });

    expect(keys).toEqual(['DEMO-101', 'DEMO-102']);
    expect(lines).toEqual(['Xray: JUnit results imported into DEMO-101.', 'Xray: Cucumber results imported into DEMO-102.']);
    expect(received.map((request) => `${request.method} ${request.path}`)).toEqual([
      'POST /api/v2/authenticate',
      'POST /api/v2/import/execution/junit',
      'POST /api/v2/import/execution/cucumber',
    ]);
    const [signIn, junit, cucumber] = received;
    const credentials = JSON.parse(signIn?.body ?? '') as Record<string, unknown>;
    expect(Object.keys(credentials).toSorted()).toEqual(['client_id', 'client_secret']);
    expect([credentials['client_id'], credentials['client_secret']]).toEqual([madeUpClientId, madeUpClientSecret]);
    expect(junit).toMatchObject({
      query: { projectKey: 'DEMO', testPlanKey: 'DEMO-7', revision: 'abc1234' },
      contentType: 'text/xml',
      authorization: `Bearer ${madeUpToken}`,
      body: madeUpJunit,
    });
    expect(cucumber).toMatchObject({ contentType: 'application/json', authorization: `Bearer ${madeUpToken}`, body: madeUpCucumber });
  });

  test('imports into an existing test execution when its key is given, and skips Cucumber unless asked', async () => {
    const keys = await uploadRunResults(settingsFor(fake.address, { testExecutionKey: 'DEMO-55', testPlanKey: undefined, revision: undefined, importCucumber: false }), {
      client: new XrayClient(fake.address),
      readResultFile: (filePath) => (filePath === resultFiles.junit ? madeUpJunit : undefined),
      log: () => undefined,
    });

    expect(keys).toEqual(['DEMO-101']);
    expect(received.at(-1)?.query).toEqual({ projectKey: 'DEMO', testExecKey: 'DEMO-55' });
  });

  test('a refused sign in fails with the status, and never prints the secret', async () => {
    const upload = uploadRunResults(settingsFor(fake.address, { clientSecret: 'a-wrong-made-up-secret' }), {
      client: new XrayClient(fake.address),
      readResultFile: () => madeUpJunit,
      log: () => undefined,
    });

    await expect(upload).rejects.toThrow(/^Sign in failed with status 401: /);
    await expect(upload).rejects.not.toThrow(/a-wrong-made-up-secret/);
    expect(received).toHaveLength(1);
  });

  test('is off without its settings: one line, success, and no request', () => {
    const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('XRAY_')));
    // An empty working folder, so a developer's own .env with real Xray settings is never read here.
    const emptyFolder = mkdtempSync(path.join(tmpdir(), 'xray-off-'));

    let output: string;
    try {
      output = execFileSync(process.execPath, [path.resolve('node_modules/jiti/lib/jiti-cli.mjs'), path.resolve('scripts/upload-to-xray.ts')], {
        cwd: emptyFolder,
        env: environment,
        encoding: 'utf8',
      });
    } finally {
      rmSync(emptyFolder, { recursive: true, force: true });
    }

    expect(output.trim()).toBe('Xray upload skipped: XRAY_CLIENT_ID and XRAY_CLIENT_SECRET are not set.');
    expect(received).toHaveLength(0);
  });
});
