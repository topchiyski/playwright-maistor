/**
 * The API client talks to the network only through this interface.
 * Tests of the framework itself use a fake transport, so they never make a real request.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface HttpRequest {
  readonly method: HttpMethod;
  /** Path below the API address, starting with a slash, for example /products/search */
  readonly path: string;
  readonly query?: Readonly<Record<string, string>> | undefined;
  readonly body?: unknown;
  readonly bearerToken?: string | undefined;
}

export interface HttpResponse {
  readonly status: number;
  /** The parsed JSON body, or undefined when the response has no body. */
  readonly body: unknown;
}

export interface HttpTransport {
  send(request: HttpRequest): Promise<HttpResponse>;
}

/** Builds the full address for a request. Kept apart so it can be tested on its own. */
export function buildRequestAddress(apiAddress: URL, request: HttpRequest): URL {
  if (!request.path.startsWith('/')) {
    throw new Error(`A request path must start with a slash, but it is "${request.path}".`);
  }
  const basePath = apiAddress.pathname.endsWith('/') ? apiAddress.pathname.slice(0, -1) : apiAddress.pathname;
  const address = new URL(apiAddress.toString());
  address.pathname = basePath + request.path;
  address.search = '';
  for (const [name, value] of Object.entries(request.query ?? {})) {
    address.searchParams.set(name, value);
  }
  return address;
}

/** Builds the request headers: JSON in and out, and the bearer token when there is one. */
export function buildRequestHeaders(request: HttpRequest): Record<string, string> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (request.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (request.bearerToken !== undefined) {
    headers['authorization'] = `Bearer ${request.bearerToken}`;
  }
  return headers;
}

/** Parses a response body. An empty body is undefined; a body that is not JSON is an error with a short excerpt. */
export function parseResponseBody(text: string, contentType: string | undefined): unknown {
  if (text.trim() === '') {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    const excerpt = text.trim().replaceAll(/\s+/g, ' ').slice(0, 120);
    throw new Error(`Expected a JSON response but got "${contentType ?? 'no content type'}": ${excerpt}`);
  }
}
