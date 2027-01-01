import type { Product, ToolshopApiClient } from './toolshop-api-client';

/**
 * The first of these products that is in stock by its own record, asked one at a time.
 * The shop's product list can lag behind: it has shown a product as in stock while the product's own
 * record, and its page, said it was sold out. So the list only says where to look.
 */
export async function findProductInStock(apiClient: Pick<ToolshopApiClient, 'getProduct'>, productIds: readonly string[]): Promise<Product> {
  for (const productId of productIds) {
    const product = await apiClient.getProduct(productId);
    if (product.inStock) {
      return product;
    }
  }
  throw new Error(`None of these ${String(productIds.length)} products is in stock: ${productIds.join(', ')}.`);
}
