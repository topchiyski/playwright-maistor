import type { HttpMethod, HttpResponse, HttpTransport } from './http-transport';
import {
  readArray,
  readBoolean,
  readNumber,
  readRecord,
  readString,
  type JsonRecord,
} from './response-reader';
import type { LoginWire } from './wire/toolshop-wire';
import { toAddCartItemWire, toRegisterUserWire } from './wire/toolshop-wire-mapping';

export interface NewCustomer {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly password: string;
  readonly dateOfBirth: string;
  readonly phone: string;
  readonly address: {
    readonly street: string;
    readonly houseNumber: string;
    readonly city: string;
    readonly state: string;
    readonly country: string;
    readonly postalCode: string;
  };
}

export interface Customer {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
}

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly inStock: boolean;
}

export interface ProductPage {
  readonly currentPage: number;
  readonly lastPage: number;
  readonly total: number;
  readonly products: readonly Product[];
}

export interface NamedItem {
  readonly id: string;
  readonly name: string;
}

export interface CartLine {
  readonly productId: string;
  readonly productName: string;
  readonly quantity: number;
}

export interface Cart {
  readonly id: string;
  readonly lines: readonly CartLine[];
}

export class ApiStatusError extends Error {
  public readonly status: number;

  public constructor(method: HttpMethod, path: string, expected: number, response: HttpResponse) {
    const excerpt = JSON.stringify(response.body ?? null).slice(0, 200);
    super(`${method} ${path} answered ${String(response.status)}, expected ${String(expected)}. Body: ${excerpt}`);
    this.name = 'ApiStatusError';
    this.status = response.status;
  }
}

function toCustomer(value: unknown, path: string): Customer {
  const record = readRecord(value, path);
  return {
    id: readString(record, 'id', path),
    firstName: readString(record, 'first_name', path),
    lastName: readString(record, 'last_name', path),
    email: readString(record, 'email', path),
  };
}

function toProduct(value: unknown, path: string): Product {
  const record = readRecord(value, path);
  return {
    id: readString(record, 'id', path),
    name: readString(record, 'name', path),
    price: readNumber(record, 'price', path),
    inStock: readBoolean(record, 'in_stock', path),
  };
}

function toProductPage(value: unknown, path: string): ProductPage {
  const record = readRecord(value, path);
  return {
    currentPage: readNumber(record, 'current_page', path),
    lastPage: readNumber(record, 'last_page', path),
    total: readNumber(record, 'total', path),
    products: readArray(record, 'data', path).map((item, index) => toProduct(item, `${path}.data[${String(index)}]`)),
  };
}

function toNamedItems(value: unknown, path: string): readonly NamedItem[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must be an array.`);
  }
  return (value as readonly unknown[]).map((item, index) => {
    const record = readRecord(item, `${path}[${String(index)}]`);
    return { id: readString(record, 'id', path), name: readString(record, 'name', path) };
  });
}

function toCart(value: unknown, path: string): Cart {
  const record = readRecord(value, path);
  const lines = readArray(record, 'cart_items', path).map((item, index) => {
    const linePath = `${path}.cart_items[${String(index)}]`;
    const line: JsonRecord = readRecord(item, linePath);
    const product = readRecord(line['product'], `${linePath}.product`);
    return {
      productId: readString(line, 'product_id', linePath),
      productName: readString(product, 'name', `${linePath}.product`),
      quantity: readNumber(line, 'quantity', linePath),
    };
  });
  return { id: readString(record, 'id', path), lines };
}

/**
 * A typed client for the Toolshop API. It builds each request, sends it through the transport,
 * checks the status code and turns the JSON into domain types.
 */
export class ToolshopApiClient {
  readonly #transport: HttpTransport;

  public constructor(transport: HttpTransport) {
    this.#transport = transport;
  }

  async #call(
    method: HttpMethod,
    path: string,
    expectedStatus: number,
    options: { query?: Record<string, string>; body?: unknown; bearerToken?: string } = {},
  ): Promise<unknown> {
    const response = await this.#transport.send({
      method,
      path,
      query: options.query,
      body: options.body,
      bearerToken: options.bearerToken,
    });
    if (response.status !== expectedStatus) {
      throw new ApiStatusError(method, path, expectedStatus, response);
    }
    return response.body;
  }

  public async registerCustomer(customer: NewCustomer): Promise<Customer> {
    const body = await this.#call('POST', '/users/register', 201, { body: toRegisterUserWire(customer) });
    return toCustomer(body, 'registeredCustomer');
  }

  /** Signs in and returns the bearer token. */
  public async logIn(email: string, password: string): Promise<string> {
    const login: LoginWire = { email, password };
    const body = await this.#call('POST', '/users/login', 200, { body: login });
    return readString(readRecord(body, 'login'), 'access_token', 'login');
  }

  public async getCurrentCustomer(bearerToken: string): Promise<Customer> {
    const body = await this.#call('GET', '/users/me', 200, { bearerToken });
    return toCustomer(body, 'currentCustomer');
  }

  /** Deletes a user. The API requires an administrator's token for this. */
  public async deleteUser(userId: string, administratorToken: string): Promise<void> {
    await this.#call('DELETE', `/users/${encodeURIComponent(userId)}`, 204, { bearerToken: administratorToken });
  }

  public async logOut(bearerToken: string): Promise<void> {
    await this.#call('GET', '/users/logout', 200, { bearerToken });
  }

  public async listProducts(pageNumber = 1): Promise<ProductPage> {
    const body = await this.#call('GET', '/products', 200, { query: { page: String(pageNumber) } });
    return toProductPage(body, 'products');
  }

  public async searchProducts(searchText: string): Promise<ProductPage> {
    const body = await this.#call('GET', '/products/search', 200, { query: { q: searchText } });
    return toProductPage(body, 'searchResults');
  }

  public async getProduct(productId: string): Promise<Product> {
    const body = await this.#call('GET', `/products/${encodeURIComponent(productId)}`, 200);
    return toProduct(body, 'product');
  }

  public async listBrands(): Promise<readonly NamedItem[]> {
    return toNamedItems(await this.#call('GET', '/brands', 200), 'brands');
  }

  public async listCategories(): Promise<readonly NamedItem[]> {
    return toNamedItems(await this.#call('GET', '/categories', 200), 'categories');
  }

  public async createCart(): Promise<string> {
    const body = await this.#call('POST', '/carts', 201);
    return readString(readRecord(body, 'createdCart'), 'id', 'createdCart');
  }

  public async addItemToCart(cartId: string, productId: string, quantity: number): Promise<void> {
    await this.#call('POST', `/carts/${encodeURIComponent(cartId)}`, 200, { body: toAddCartItemWire(productId, quantity) });
  }

  public async getCart(cartId: string): Promise<Cart> {
    return toCart(await this.#call('GET', `/carts/${encodeURIComponent(cartId)}`, 200), 'cart');
  }

  public async deleteCart(cartId: string): Promise<void> {
    await this.#call('DELETE', `/carts/${encodeURIComponent(cartId)}`, 204);
  }
}
