import { describe, expect, test } from 'vitest';

import { FetchTransport, type FetchFunction } from '../../src/api/fetch-transport';

interface RecordedCall {
  readonly input: string;
  readonly init: RequestInit;
}

/** A fetch function that records its calls and answers with a fixed response. Never touches the network. */
function recordingFetch(calls: RecordedCall[], answer: () => Response): FetchFunction {
  return (input, init) => {
    calls.push({ input, init });
    return Promise.resolve(answer());
  };
}

describe('FetchTransport', () => {
  test('sends the method, address, headers and JSON body', async () => {
    const calls: RecordedCall[] = [];
    const transport = new FetchTransport(
      new URL('https://api.example.com'),
      recordingFetch(calls, () => Response.json({ result: 'signed in' })),
    );

    await transport.send({ method: 'POST', path: '/users/login', body: { email: 'ada@example.com' } });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.input).toBe('https://api.example.com/users/login');
    expect(calls[0]?.init).toEqual({
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: '{"email":"ada@example.com"}',
    });
  });

  test('returns the status and the parsed body', async () => {
    const transport = new FetchTransport(
      new URL('https://api.example.com'),
      recordingFetch([], () => Response.json({ id: 'user-1' }, { status: 201 })),
    );

    await expect(transport.send({ method: 'GET', path: '/users/me', bearerToken: 'token-1' })).resolves.toEqual({
      status: 201,
      body: { id: 'user-1' },
    });
  });

  test('returns an undefined body for an empty answer', async () => {
    const transport = new FetchTransport(
      new URL('https://api.example.com'),
      recordingFetch([], () => new Response(null, { status: 204 })),
    );

    await expect(transport.send({ method: 'DELETE', path: '/users/user-1' })).resolves.toEqual({
      status: 204,
      body: undefined,
    });
  });
});
