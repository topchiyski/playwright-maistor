import type { APIRequestContext } from '@playwright/test';

import {
  buildRequestAddress,
  buildRequestHeaders,
  parseResponseBody,
  type HttpRequest,
  type HttpResponse,
  type HttpTransport,
} from './http-transport';

/** The real transport: Playwright's API request context. Used by the sample suite, never by the self-tests. */
export class PlaywrightTransport implements HttpTransport {
  readonly #requestContext: APIRequestContext;
  readonly #apiAddress: URL;

  public constructor(requestContext: APIRequestContext, apiAddress: URL) {
    this.#requestContext = requestContext;
    this.#apiAddress = apiAddress;
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    const address = buildRequestAddress(this.#apiAddress, request);
    const response = await this.#requestContext.fetch(address.toString(), {
      method: request.method,
      headers: buildRequestHeaders(request),
      ...(request.body === undefined ? {} : { data: request.body }),
    });
    const text = await response.text();
    return {
      status: response.status(),
      body: parseResponseBody(text, response.headers()['content-type']),
    };
  }
}
