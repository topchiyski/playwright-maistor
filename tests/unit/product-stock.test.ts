import { describe, expect, test } from 'vitest';

import { findProductInStock } from '../../src/api/product-stock';
import type { Product } from '../../src/api/toolshop-api-client';

function shopWith(stockById: Readonly<Record<string, boolean>>): { askedFor: string[]; getProduct: (productId: string) => Promise<Product> } {
  const askedFor: string[] = [];
  return {
    askedFor,
    getProduct: (productId) => {
      askedFor.push(productId);
      return Promise.resolve({ id: productId, name: `Name of ${productId}`, price: 14.15, inStock: stockById[productId] ?? false });
    },
  };
}

describe('finding a product in stock', () => {
  test('passes over a product whose own record says it is sold out', async () => {
    const shop = shopWith({ pliers: false, hammer: true, saw: true });

    const product = await findProductInStock(shop, ['pliers', 'hammer', 'saw']);

    expect(product.id).toBe('hammer');
    expect(shop.askedFor).toEqual(['pliers', 'hammer']);
  });

  test('says which products it asked for when none is in stock', async () => {
    const search = findProductInStock(shopWith({}), ['pliers', 'hammer']);

    await expect(search).rejects.toThrow('None of these 2 products is in stock: pliers, hammer.');
  });
});
