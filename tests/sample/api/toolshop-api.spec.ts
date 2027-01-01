import { findProductInStock } from '../../../src/api/product-stock';
import { ApiStatusError } from '../../../src/api/toolshop-api-client';
import { expect, test } from '../../../src/fixtures/sample-fixtures';

// API checks through the typed client. Each endpoint is named in the site's OpenAPI description.

test.describe('Toolshop API', { tag: '@api' }, () => {
  test('the product list is paged and typed', { tag: '@smoke' }, async ({ apiClient }) => {
    const firstPage = await apiClient.listProducts(1);

    expect(firstPage.currentPage).toBe(1);
    expect(firstPage.total).toBeGreaterThan(0);
    expect(firstPage.products.length).toBeGreaterThan(0);
    for (const product of firstPage.products) {
      expect(product.price).toBeGreaterThan(0);
    }
  });

  test('a search returns only products whose name matches', async ({ apiClient }) => {
    const results = await apiClient.searchProducts('pliers');

    expect(results.products.length).toBeGreaterThan(0);
    for (const product of results.products) {
      expect(product.name.toLowerCase()).toContain('pliers');
    }
  });

  test('a product read by id matches the list, its stock aside', async ({ apiClient }) => {
    const listed = (await apiClient.listProducts(1)).products[0];
    expect(listed).toBeDefined();
    if (listed === undefined) {
      return;
    }

    const product = await apiClient.getProduct(listed.id);

    // Everything but the stock: the list can lag behind it, which says nothing about this request.
    expect(product).toEqual({ ...listed, inStock: product.inStock });
  });

  test('brands and categories are listed', async ({ apiClient }) => {
    const [brands, categories] = await Promise.all([apiClient.listBrands(), apiClient.listCategories()]);

    expect(brands.length).toBeGreaterThan(0);
    expect(categories.length).toBeGreaterThan(0);
  });

  test('a registered customer can sign in and read their own account', async ({ apiClient, registeredCustomer }) => {
    const token = await apiClient.logIn(registeredCustomer.customer.email, registeredCustomer.password);

    const currentCustomer = await apiClient.getCurrentCustomer(token);

    expect(currentCustomer).toEqual(registeredCustomer.customer);
    await apiClient.logOut(token);
  });

  test('a wrong password is refused with 401', async ({ apiClient, registeredCustomer }) => {
    const signIn = apiClient.logIn(registeredCustomer.customer.email, 'Wrong-Password-1');

    await expect(signIn).rejects.toThrow(ApiStatusError);
    await expect(signIn).rejects.toMatchObject({ status: 401 });
  });

  test('a cart can be created, filled, read and deleted', async ({ apiClient }) => {
    const hammers = (await apiClient.searchProducts('hammer')).products;
    const product = await findProductInStock(apiClient, hammers.map((hammer) => hammer.id));
    const cartId = await apiClient.createCart();

    try {
      await apiClient.addItemToCart(cartId, product.id, 2);
      const cart = await apiClient.getCart(cartId);

      expect(cart.lines).toEqual([{ productId: product.id, productName: product.name, quantity: 2 }]);
    } finally {
      await apiClient.deleteCart(cartId);
    }
  });
});
