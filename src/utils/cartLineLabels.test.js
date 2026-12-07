import { createCartItem } from './cartItem';
import { cartLineName, cartLineOptionLabels } from './cartLineLabels';

// The cart shows the option labels in the visitor's language, taken from the
// ids the line already carries. The English text on the line stays as it was:
// it is what the order payload sends and what the order documents keep.

const configuredLine = {
  name: 'Margherita (Large, Classic, Extra cheese)',
  productName: 'Margherita',
  size: 'Large',
  sizeId: 'size-large',
  crust: 'Classic',
  toppings: ['Extra cheese'],
  config: { sizeLabel: 'Large', crustId: 'crust-classic', toppingIds: ['topping-cheese'] },
};

describe('cartLineOptionLabels', () => {
  it('translates size, crust and toppings from the stored ids', () => {
    expect(cartLineOptionLabels(configuredLine, 'ar')).toEqual({
      size: 'كبير',
      crust: 'كلاسيك',
      toppings: ['جبنة إضافية'],
    });
    expect(cartLineOptionLabels(configuredLine, 'it')).toEqual({
      size: 'Grande',
      crust: 'Classica',
      toppings: ['Formaggio in più'],
    });
  });

  it('leaves English alone', () => {
    expect(cartLineOptionLabels(configuredLine, 'en')).toEqual({
      size: 'Large',
      crust: 'Classic',
      toppings: ['Extra cheese'],
    });
  });

  it('keeps the stored text for a line with no ids', () => {
    const restored = { name: 'Margherita (Large)', size: 'Large', crust: null, toppings: [] };
    expect(cartLineOptionLabels(restored, 'ar')).toEqual({
      size: 'Large',
      crust: '',
      toppings: [],
    });
  });

  it('keeps the stored topping names when the id list does not line up', () => {
    const odd = {
      toppings: ['Extra cheese', 'Mushroom'],
      config: { toppingIds: ['topping-cheese'] },
    };
    expect(cartLineOptionLabels(odd, 'ar').toppings).toEqual(['Extra cheese', 'Mushroom']);
  });

  it('survives a missing item', () => {
    expect(cartLineOptionLabels(null, 'ar')).toEqual({ size: '', crust: '', toppings: [] });
  });
});

describe('cartLineName', () => {
  it('drops the English option list when the bare name is known', () => {
    expect(cartLineName(configuredLine)).toBe('Margherita');
  });

  it('falls back to the full name for lines that only have that', () => {
    expect(cartLineName({ name: 'Margherita (Large)' })).toBe('Margherita (Large)');
  });
});

describe('createCartItem', () => {
  const product = {
    id: 'pizza-1',
    name: 'Margherita',
    basePrice: 10,
    image: 'pizza.jpg',
    sizes: [
      { id: 'size-small', label: 'Small', adjust: 0 },
      { id: 'size-large', label: 'Large', adjust: 4 },
    ],
    crusts: [{ id: 'crust-classic', label: 'Classic', price: 0 }],
    toppings: [{ id: 'topping-cheese', name: 'Extra cheese', price: 1 }],
    maxToppings: 3,
  };

  it('keeps the option ids the cart line needs to translate itself', () => {
    const line = createCartItem(product, {
      sizeLabel: 'Large',
      crustId: 'crust-classic',
      toppingIds: ['topping-cheese'],
      qty: 1,
    });
    expect(line.sizeId).toBe('size-large');
    expect(line.productName).toBe('Margherita');
    // The order payload still gets the text it always got.
    expect(line.size).toBe('Large');
    expect(line.crust).toBe('Classic');
    expect(line.toppings).toEqual(['Extra cheese']);
    expect(line.config).toEqual({
      sizeLabel: 'Large',
      crustId: 'crust-classic',
      toppingIds: ['topping-cheese'],
      instructions: '',
    });
    expect(cartLineOptionLabels(line, 'ar')).toEqual({
      size: 'كبير',
      crust: 'كلاسيك',
      toppings: ['جبنة إضافية'],
    });
  });
});
