import {
  buildRequestAddress,
  buildRequestHeaders,
  parseResponseBody,
  type HttpRequest,
  type HttpResponse,
  type HttpTransport,
} from './http-transport';

export type FetchFunction = (input: string, init: RequestInit) => Promise<Response>;

/**
 * A transport on Node.js's own fetch. Playwright does not record these requests in traces, so this is
 * the transport for calls that carry secrets, such as the administrator's sign in and the cleanup.
 */
export class FetchTransport implements HttpTransport {
  readonly #apiAddress: URL;
  readonly #fetchFunction: FetchFunction;

  public constructor(apiAddress: URL, fetchFunction: FetchFunction = (input, init) => fetch(input, init)) {
    this.#apiAddress = apiAddress;
    this.#fetchFunction = fetchFunction;
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    const address = buildRequestAddress(this.#apiAddress, request);
    const response = await this.#fetchFunction(address.toString(), {
      method: request.method,
      headers: buildRequestHeaders(request),
      ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: parseResponseBody(text, response.headers.get('content-type') ?? undefined),
    };
  }
}
