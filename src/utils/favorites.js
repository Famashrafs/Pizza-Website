import { createCartItem, createSimpleCartItem, hasCustomization } from './cartItem';

// A favorite is a saved reference, not a cart line.
//
// It stores only what the card needs to draw itself (id, name, price, image) —
// no `productId` and no configuration — while the cart, checkout and the
// server-side order core all identify a line by `productId` and reprice it
// from the live catalog. Passing the stored favorite straight to `addItem`
// therefore produced a line the backend could not resolve ("This item is no
// longer on the menu"), and the order failed at checkout.
//
// Every path that orders from a favorite goes through here instead: resolve the
// favorite against the live catalog first, then build a real cart item.
export function resolveFavoriteProduct(favorite, products = []) {
  if (!favorite) return null;
  // Older favorites were stored before `productId` was written; their `id` is
  // the product id, so the fallback keeps them working.
  const id = favorite.productId || favorite.id;
  return (products || []).find((product) => product.id === id) || null;
}

// Returns { status, item, product }:
//   ok          - `item` is a valid cart line
//   missing     - the product is not on the menu any more
//   unavailable - the product exists but is sold out
//   invalid     - the product exists but no valid default configuration
export function favoriteToCartItem(favorite, products = []) {
  const product = resolveFavoriteProduct(favorite, products);
  if (!product) return { status: 'missing', item: null, product: null };
  if (product.available === false) {
    return { status: 'unavailable', item: null, product };
  }

  // A customizable product opens at its defaults here; the cart line still
  // carries the full configuration, so the server reprices it exactly.
  const item = hasCustomization(product)
    ? createCartItem(product, {})
    : createSimpleCartItem(product);

  if (!item) return { status: 'invalid', item: null, product };
  return { status: 'ok', item, product };
}

export default favoriteToCartItem;
