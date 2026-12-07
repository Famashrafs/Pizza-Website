import { favoriteToCartItem, resolveFavoriteProduct } from './favorites';
import { hasCustomization } from './cartItem';

// Ordering from a favorite: the saved card carries no productId and no
// configuration, while the cart and the order backend identify every line by
// productId and reprice it from the live catalog. Passing the stored record
// straight to the cart produced a line the backend could not resolve, so the
// checkout failed with "This item is no longer on the menu."

const simple = {
  id: 'p-simple',
  name: 'Garlic Bread',
  basePrice: 4.5,
  available: true,
  image: '/img/garlic.png',
};

const customizable = {
  id: 'p-pizza',
  name: 'Margherita',
  basePrice: 11.99,
  available: true,
  image: '/img/pizza.png',
  sizes: [
    { label: 'Medium', adjust: 0 },
    { label: 'Large', adjust: 4 },
  ],
  crusts: [{ id: 'classic', label: 'Classic', price: 0 }],
  toppings: [{ id: 'cheese', name: 'Extra cheese', price: 1.5 }],
  defaultSize: 'Medium',
  defaultCrust: 'classic',
};

const catalog = [simple, customizable];

describe('resolveFavoriteProduct', () => {
  it('resolves a favorite saved with a productId', () => {
    expect(
      resolveFavoriteProduct({ id: 'p-simple__x', productId: 'p-simple' }, catalog)
    ).toBe(simple);
  });

  it('resolves a legacy favorite that only has an id', () => {
    expect(resolveFavoriteProduct({ id: 'p-pizza' }, catalog)).toBe(customizable);
  });

  it('returns null when the product left the menu', () => {
    expect(resolveFavoriteProduct({ id: 'gone' }, catalog)).toBeNull();
  });
});

describe('favoriteToCartItem', () => {
  it('builds a real cart line with a productId for a simple item', () => {
    const { status, item } = favoriteToCartItem(
      { id: 'p-simple', name: 'Garlic Bread', price: 4.5, image: '/img/garlic.png' },
      catalog
    );

    expect(status).toBe('ok');
    expect(item.productId).toBe('p-simple');
    expect(item.qty).toBe(1);
    expect(item.price).toBe(4.5);
    expect(item.lineTotal).toBe(4.5);
  });

  it('prices a customizable favorite from the live catalog, not the saved price', () => {
    const stale = {
      id: 'p-pizza',
      name: 'Margherita',
      price: 1, // a price that is no longer true
      image: '/img/pizza.png',
    };
    const { status, item, product } = favoriteToCartItem(stale, catalog);

    expect(status).toBe('ok');
    expect(hasCustomization(product)).toBe(true);
    expect(item.productId).toBe('p-pizza');
    expect(item.price).toBe(11.99);
    expect(item.size).toBe('Medium');
    expect(item.crust).toBe('Classic');
  });

  it('refuses a sold-out product', () => {
    const { status } = favoriteToCartItem({ id: 'p-simple' }, [
      { ...simple, available: false },
    ]);
    expect(status).toBe('unavailable');
  });

  it('refuses a product that is no longer on the menu', () => {
    const { status } = favoriteToCartItem({ id: 'gone' }, catalog);
    expect(status).toBe('missing');
  });

  it('never returns a line without a productId', () => {
    for (const fav of [
      { id: 'p-simple' },
      { id: 'p-pizza' },
      { id: 'gone' },
    ]) {
      const { item } = favoriteToCartItem(fav, catalog);
      if (item) expect(item.productId).toBeTruthy();
    }
  });
});
