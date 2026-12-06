import { describe, expect, test } from 'vitest';

import { buildRequestAddress, buildRequestHeaders, parseResponseBody } from '../../src/api/http-transport';

const apiAddress = new URL('https://api.example.com');

describe('buildRequestAddress', () => {
  test('joins the API address and the path', () => {
    expect(buildRequestAddress(apiAddress, { method: 'GET', path: '/products' }).toString()).toBe(
      'https://api.example.com/products',
    );
  });

  test('keeps a base path and adds the query, encoded', () => {
    const address = buildRequestAddress(new URL('http://localhost:8091/api/'), {
      method: 'GET',
      path: '/products/search',
      query: { q: 'claw hammer', page: '2' },
    });

    expect(address.toString()).toBe('http://localhost:8091/api/products/search?q=claw+hammer&page=2');
  });

  test('rejects a path without a leading slash', () => {
    expect(() => buildRequestAddress(apiAddress, { method: 'GET', path: 'products' })).toThrow(/must start with a slash/);
  });
});

describe('buildRequestHeaders', () => {
  test('always asks for JSON', () => {
    expect(buildRequestHeaders({ method: 'GET', path: '/brands' })).toEqual({ accept: 'application/json' });
  });

  test('adds the content type for a body and the bearer token when given', () => {
    expect(buildRequestHeaders({ method: 'POST', path: '/carts/1', body: { quantity: 1 }, bearerToken: 'token-1' })).toEqual({
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: 'Bearer token-1',
    });
  });
});

describe('parseResponseBody', () => {
  test('parses JSON', () => {
    expect(parseResponseBody('{"id":"1"}', 'application/json')).toEqual({ id: '1' });
  });

  test('returns undefined for an empty body', () => {
    expect(parseResponseBody('  ', undefined)).toBeUndefined();
  });

  test('explains a body that is not JSON, with a short excerpt', () => {
    expect(() => parseResponseBody('<html> <title>One moment, please...</title>', 'text/html')).toThrow(
      'Expected a JSON response but got "text/html": <html> <title>One moment, please...</title>',
    );
  });
});
