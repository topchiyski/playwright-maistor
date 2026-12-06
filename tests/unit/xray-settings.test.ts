import { describe, expect, test } from 'vitest';

import { readXraySettings } from '../../src/xray/xray-settings';

// Every value here is made up.
const complete = { XRAY_CLIENT_ID: 'made-up-id', XRAY_CLIENT_SECRET: 'made-up-secret', XRAY_PROJECT_KEY: 'DEMO' };

describe('the Xray settings', () => {
  test('are off when neither the client id nor the secret is set, empty values included', () => {
    expect(readXraySettings({})).toEqual({ kind: 'off', reason: 'XRAY_CLIENT_ID and XRAY_CLIENT_SECRET are not set' });
    expect(readXraySettings({ XRAY_CLIENT_ID: ' ', XRAY_CLIENT_SECRET: '', XRAY_PROJECT_KEY: 'DEMO' }).kind).toBe('off');
  });

  test('are on with the three required values, and default to Xray Cloud', () => {
    expect(readXraySettings(complete)).toEqual({
      kind: 'on',
      settings: {
        clientId: 'made-up-id',
        clientSecret: 'made-up-secret',
        projectKey: 'DEMO',
        testPlanKey: undefined,
        testExecutionKey: undefined,
        revision: undefined,
        importCucumber: false,
        baseAddress: new URL('https://xray.cloud.getxray.app'),
      },
    });
  });

  test('read the optional keys, the revision and the Cucumber switch', () => {
    const result = readXraySettings({
      ...complete,
      XRAY_TEST_PLAN_KEY: 'DEMO-7',
      XRAY_TEST_EXECUTION_KEY: 'DEMO-55',
      XRAY_REVISION: 'abc1234',
      XRAY_IMPORT_CUCUMBER: 'true',
      XRAY_BASE_URL: 'https://eu.xray.cloud.getxray.app',
    });
    expect(result).toMatchObject({
      kind: 'on',
      settings: { testPlanKey: 'DEMO-7', testExecutionKey: 'DEMO-55', revision: 'abc1234', importCucumber: true, baseAddress: new URL('https://eu.xray.cloud.getxray.app') },
    });
  });

  test('half a configuration is an error that names every problem, never a silent skip', () => {
    expect(() => readXraySettings({ XRAY_CLIENT_ID: 'made-up-id' })).toThrow(
      'The Xray settings are incomplete: XRAY_CLIENT_SECRET is missing; XRAY_PROJECT_KEY is missing.',
    );
    expect(() => readXraySettings({ XRAY_CLIENT_SECRET: 'made-up-secret', XRAY_PROJECT_KEY: 'demo' })).toThrow(
      'The Xray settings are incomplete: XRAY_CLIENT_ID is missing; XRAY_PROJECT_KEY must look like PROJ.',
    );
  });

  test('reject malformed keys, switches and addresses', () => {
    expect(() => readXraySettings({ ...complete, XRAY_TEST_PLAN_KEY: 'DEMO7', XRAY_TEST_EXECUTION_KEY: 'demo-1' })).toThrow(
      'XRAY_TEST_PLAN_KEY must look like PROJ-123; XRAY_TEST_EXECUTION_KEY must look like PROJ-123.',
    );
    expect(() => readXraySettings({ ...complete, XRAY_IMPORT_CUCUMBER: 'yes' })).toThrow('XRAY_IMPORT_CUCUMBER must be true or false.');
    expect(() => readXraySettings({ ...complete, XRAY_BASE_URL: 'http://xray.example.com' })).toThrow('XRAY_BASE_URL must use https.');
    expect(() => readXraySettings({ ...complete, XRAY_BASE_URL: 'not an address' })).toThrow('XRAY_BASE_URL is not an address.');
  });

  test('allow plain http only on the local address, for a fake server in tests', () => {
    expect(readXraySettings({ ...complete, XRAY_BASE_URL: 'http://127.0.0.1:4010' })).toMatchObject({
      settings: { baseAddress: new URL('http://127.0.0.1:4010') },
    });
  });
});
