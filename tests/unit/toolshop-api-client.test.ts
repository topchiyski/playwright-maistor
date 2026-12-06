import { describe, expect, test } from 'vitest';

import { ResponseShapeError } from '../../src/api/response-reader';
import { ApiStatusError, ToolshopApiClient } from '../../src/api/toolshop-api-client';
import { toRegisterUserWire } from '../../src/api/wire/toolshop-wire-mapping';
import { CustomerBuilder } from '../../src/data/customer-builder';
import { FakeTransport } from './support/fake-transport';
import {
  cartItemWire,
  cartWire,
  customerWire,
  productPageWire,
  productWire,
  tokenWire,
} from './support/wire/sample-responses';

describe('ToolshopApiClient request building', () => {
  test('registerCustomer posts the mapped customer to /users/register', async () => {
    const transport = new FakeTransport().answerWith(201, customerWire('user-1', 'Ada', 'Lovelace', 'ada@example.com'));
    const customer = new CustomerBuilder().withFirstName('Ada').withLastName('Lovelace').build();

    await new ToolshopApiClient(transport).registerCustomer(customer);

    expect(transport.requests).toHaveLength(1);
    expect(transport.requests[0]).toMatchObject({ method: 'POST', path: '/users/register' });
    expect(transport.requests[0]?.body).toEqual(toRegisterUserWire(customer));
  });

  test('deleteUser sends the administrator token and an encoded user id', async () => {
    const transport = new FakeTransport().answerWith(204);

    await new ToolshopApiClient(transport).deleteUser('user/1', 'admin-token');

    expect(transport.requests[0]).toMatchObject({ method: 'DELETE', path: '/users/user%2F1', bearerToken: 'admin-token' });
  });

  test('searchProducts puts the search text in the q parameter', async () => {
    const transport = new FakeTransport().answerWith(200, productPageWire([]));

    await new ToolshopApiClient(transport).searchProducts('claw hammer');

    expect(transport.requests[0]).toMatchObject({ method: 'GET', path: '/products/search', query: { q: 'claw hammer' } });
  });

  test('addItemToCart posts the item to the cart', async () => {
    const transport = new FakeTransport().answerWith(200, { result: 'item added or updated' });

    await new ToolshopApiClient(transport).addItemToCart('cart-1', 'product-1', 3);

    expect(transport.requests[0]).toMatchObject({ method: 'POST', path: '/carts/cart-1' });
    expect(transport.requests[0]?.body).toEqual(cartItemWire('product-1', 3));
  });

  test('getCurrentCustomer sends the bearer token', async () => {
    const transport = new FakeTransport().answerWith(200, customerWire('user-1', 'Ada', 'Lovelace', 'ada@example.com'));

    const customer = await new ToolshopApiClient(transport).getCurrentCustomer('token-1');

    expect(transport.requests[0]).toMatchObject({ method: 'GET', path: '/users/me', bearerToken: 'token-1' });
    expect(customer).toEqual({ id: 'user-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' });
  });
});

describe('ToolshopApiClient response parsing', () => {
  test('logIn returns the access token', async () => {
    const transport = new FakeTransport().answerWith(200, tokenWire('token-1'));

    await expect(new ToolshopApiClient(transport).logIn('ada@example.com', 'Secret-Password-1')).resolves.toBe('token-1');
    expect(transport.requests[0]?.body).toEqual({ email: 'ada@example.com', password: 'Secret-Password-1' });
  });

  test('listProducts turns the page into camelCase domain types', async () => {
    const transport = new FakeTransport().answerWith(200, productPageWire([productWire('product-1', 'Claw Hammer', 13.41)], 2));

    await expect(new ToolshopApiClient(transport).listProducts(2)).resolves.toEqual({
      currentPage: 2,
      lastPage: 6,
      total: 50,
      products: [{ id: 'product-1', name: 'Claw Hammer', price: 13.41, inStock: true }],
    });
    expect(transport.requests[0]?.query).toEqual({ page: '2' });
  });

  test('getCart reads each line with its product name', async () => {
    const transport = new FakeTransport().answerWith(200, cartWire('cart-1', 'product-1', 'Pliers', 2));

    await expect(new ToolshopApiClient(transport).getCart('cart-1')).resolves.toEqual({
      id: 'cart-1',
      lines: [{ productId: 'product-1', productName: 'Pliers', quantity: 2 }],
    });
  });

  test('listBrands reads id and name of each brand', async () => {
    const transport = new FakeTransport().answerWith(200, [{ id: 'brand-1', name: 'ForgeFlex Tools', slug: 'forgeflex' }]);

    await expect(new ToolshopApiClient(transport).listBrands()).resolves.toEqual([{ id: 'brand-1', name: 'ForgeFlex Tools' }]);
  });

  test('a wrong status code fails with the method, path and both codes', async () => {
    const transport = new FakeTransport().answerWith(422, { email: ['A customer with this email address already exists.'] });

    const registration = new ToolshopApiClient(transport).registerCustomer(new CustomerBuilder().build());

    await expect(registration).rejects.toThrow(ApiStatusError);
    await expect(registration).rejects.toThrow(/POST \/users\/register answered 422, expected 201/);
  });

  test('a changed response shape fails with the path of the bad field', async () => {
    const changedProduct = { ...productWire('product-1', 'Pliers', 12.01), price: '12.01' };
    const transport = new FakeTransport().answerWith(200, productPageWire([changedProduct]));

    const listing = new ToolshopApiClient(transport).listProducts();

    await expect(listing).rejects.toThrow(ResponseShapeError);
    await expect(listing).rejects.toThrow('products.data[0].price must be a number, but it is string.');
  });
});
