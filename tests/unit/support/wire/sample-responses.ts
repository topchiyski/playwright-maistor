/**
 * Sample API responses in the API's own JSON field names (snake_case), shaped like the OpenAPI
 * description and the live answers read on the day the client was written.
 */

export function productWire(id: string, name: string, price: number): Record<string, unknown> {
  return { id, name, price, in_stock: true, description: 'A tool', is_rental: false };
}

export function productPageWire(products: readonly Record<string, unknown>[], currentPage = 1): Record<string, unknown> {
  return { current_page: currentPage, last_page: 6, total: 50, per_page: 9, data: products };
}

export function customerWire(id: string, firstName: string, lastName: string, email: string): Record<string, unknown> {
  return { id, first_name: firstName, last_name: lastName, email, enabled: true };
}

export function tokenWire(accessToken: string): Record<string, unknown> {
  return { access_token: accessToken, token_type: 'bearer', expires_in: 300 };
}

export function cartWire(cartId: string, productId: string, productName: string, quantity: number): Record<string, unknown> {
  return {
    id: cartId,
    cart_items: [{ id: 'line-1', quantity, product_id: productId, product: productWire(productId, productName, 12.01) }],
  };
}

export function cartItemWire(productId: string, quantity: number): Record<string, unknown> {
  return { product_id: productId, quantity };
}
