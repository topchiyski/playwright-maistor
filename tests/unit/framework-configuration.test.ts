import { describe, expect, test } from 'vitest';

import {
  ConfigurationError,
  defaultApiAddress,
  defaultSiteAddress,
  readConfiguration,
} from '../../src/configuration/framework-configuration';

describe('readConfiguration', () => {
  test('uses the default addresses when nothing is set', () => {
    const configuration = readConfiguration({});

    expect(configuration.siteAddress.toString()).toBe(`${defaultSiteAddress}/`);
    expect(configuration.apiAddress.toString()).toBe(`${defaultApiAddress}/`);
    expect(configuration.administrator).toBeUndefined();
  });

  test('reads addresses and administrator from the variables, trimming spaces', () => {
    const configuration = readConfiguration({
      TOOLSHOP_BASE_URL: ' http://localhost:4200 ',
      TOOLSHOP_API_URL: 'http://localhost:8091',
      TOOLSHOP_ADMIN_EMAIL: 'admin@example.com',
      TOOLSHOP_ADMIN_PASSWORD: 'Some-Password-1',
    });

    expect(configuration.siteAddress.host).toBe('localhost:4200');
    expect(configuration.apiAddress.port).toBe('8091');
    expect(configuration.administrator).toEqual({ email: 'admin@example.com', password: 'Some-Password-1' });
  });

  test('treats an empty variable as not set', () => {
    expect(readConfiguration({ TOOLSHOP_BASE_URL: '' }).siteAddress.toString()).toBe(`${defaultSiteAddress}/`);
  });

  test('rejects an address that is not a web address, naming the variable', () => {
    expect(() => readConfiguration({ TOOLSHOP_API_URL: 'not an address' })).toThrow(
      new ConfigurationError(
        'TOOLSHOP_API_URL must be a full web address such as https://api.practicesoftwaretesting.com, but it is "not an address".',
      ),
    );
  });

  test('rejects an address that is not http or https', () => {
    expect(() => readConfiguration({ TOOLSHOP_BASE_URL: 'ftp://example.com' })).toThrow(/must start with https:\/\/ or http:\/\//);
  });

  test('rejects half of the administrator credentials', () => {
    expect(() => readConfiguration({ TOOLSHOP_ADMIN_EMAIL: 'admin@example.com' })).toThrow(/Set both/);
    expect(() => readConfiguration({ TOOLSHOP_ADMIN_PASSWORD: 'Some-Password-1' })).toThrow(/Set both/);
  });

  test('rejects an administrator email without an at sign', () => {
    expect(() =>
      readConfiguration({ TOOLSHOP_ADMIN_EMAIL: 'admin', TOOLSHOP_ADMIN_PASSWORD: 'Some-Password-1' }),
    ).toThrow(/must be an email address/);
  });
});
