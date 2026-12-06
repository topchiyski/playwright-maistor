import type { HttpRequest, HttpResponse, HttpTransport } from '../../../src/api/http-transport';

/**
 * A transport that never touches the network. A test queues the answers it wants,
 * then reads `requests` to check exactly what the client sent.
 */
export class FakeTransport implements HttpTransport {
  public readonly requests: HttpRequest[] = [];
  readonly #answers: HttpResponse[] = [];

  public answerWith(status: number, body?: unknown): this {
    this.#answers.push({ status, body });
    return this;
  }

  public send(request: HttpRequest): Promise<HttpResponse> {
    this.requests.push(request);
    const answer = this.#answers.shift();
    if (answer === undefined) {
      return Promise.reject(new Error(`FakeTransport has no answer queued for ${request.method} ${request.path}.`));
    }
    return Promise.resolve(answer);
  }
}
