// Price parity: the client estimate and the authoritative server total.
//
// src/utils/cartPricing.js and functions/lib/orderCore.js implement the same
// totals rules, and both files carry a "keep in sync" comment. A comment cannot
// fail a build, so this test runs the same carts through both and asserts the
// money math is identical. If someone changes tax, delivery, promo or rounding
// on one side only, this test fails.
//
// The two sides take different input shapes on purpose, and this file mirrors
// production exactly:
//   - the client receives the object built by
//     src/services/restaurantService.js#getRestaurantSettings (nested
//     `delivery.baseFee` / `delivery.freeDeliveryThreshold`) and prices lines
//     from `item.price`;
//   - the server receives the raw `restaurants/{id}` Firestore document
//     (flat `deliveryFee` / `freeDeliveryThreshold`) and prices lines from
//     `item.unitPrice`.
const { calculateTotals: clientTotals } = require('./cartPricing.js');
const {
  calculateTotals: serverTotals,
  PROMO_CODES: SERVER_PROMO_CODES,
} = require('../../functions/lib/orderCore.js');
const {
  RESTAURANT_SETTINGS: CLIENT_SETTINGS,
} = require('../config/restaurant.js');
const {
  RESTAURANT_SETTINGS: SERVER_SETTINGS,
  PROMO_CODES: SERVER_DEFAULT_PROMO_CODES,
} = require('../../functions/lib/restaurantDefaults.js');

// Same mapping as src/services/restaurantService.js#getRestaurantSettings.
function toClientSettings(doc) {
  if (!doc) return undefined;
  const numberOr = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  };
  return {
    taxRate: numberOr(doc.taxRate, CLIENT_SETTINGS.taxRate),
    delivery: {
      baseFee: numberOr(doc.deliveryFee, CLIENT_SETTINGS.delivery.baseFee),
      freeDeliveryThreshold: numberOr(
        doc.freeDeliveryThreshold,
        CLIENT_SETTINGS.delivery.freeDeliveryThreshold
      ),
    },
    deliveryEnabled: doc.deliveryEnabled !== false,
  };
}

// A cart line carries both money fields so each side reads its own:
// `price` for the client, `unitPrice` for the server (as the catalog does).
const line = (id, price, qty) => ({ id, price, unitPrice: price, qty });

// Realistic prices only (two decimals): both sides round to cents, and this
// suite is about the rules, not about float representation.
const CARTS = [
  { name: 'single item under the free-delivery threshold', items: [line('margherita', 12.5, 1)] },
  { name: 'several lines', items: [line('margherita', 12.5, 2), line('pepperoni', 14.75, 1), line('cola', 2.5, 3)] },
  { name: 'exactly at the free-delivery threshold', items: [line('family', 35, 1)] },
  { name: 'one cent under the free-delivery threshold', items: [line('family', 34.99, 1)] },
  { name: 'empty cart', items: [] },
];

const SETTINGS_DOCS = [
  { name: 'no settings document yet (both sides use their own defaults)', doc: null },
  {
    name: 'default restaurant document',
    doc: { taxRate: 0.08, deliveryFee: 3.99, freeDeliveryThreshold: 35, minOrder: 0 },
  },
  {
    name: 'owner-edited document (different tax, fee and threshold)',
    doc: { taxRate: 0.05, deliveryFee: 5.5, freeDeliveryThreshold: 50, minOrder: 10 },
  },
  {
    name: 'zero tax and free delivery',
    doc: { taxRate: 0, deliveryFee: 0, freeDeliveryThreshold: 0 },
  },
  {
    name: 'malformed document (both sides must fall back, never to zero)',
    doc: { taxRate: 'abc', deliveryFee: -1, freeDeliveryThreshold: null },
  },
];

const PROMOS = ['', 'PIZZA10', 'WELCOME5', 'FREEDELIVERY', ' pizza10 ', 'NOPE'];
const FULFILLMENTS = ['delivery', 'pickup'];

const MONEY_FIELDS = [
  'subtotal',
  'itemCount',
  'discount',
  'promoCode',
  'freeDelivery',
  'deliveryFee',
  'deliveryReason',
  'tax',
  'taxRate',
  'total',
  'fulfillmentType',
];

function pick(totals) {
  return MONEY_FIELDS.reduce((acc, field) => {
    acc[field] = totals[field];
    return acc;
  }, {});
}

function cases() {
  const out = [];
  CARTS.forEach((cart) => {
    SETTINGS_DOCS.forEach((settings) => {
      PROMOS.forEach((promoCode) => {
        FULFILLMENTS.forEach((fulfillmentType) => {
          out.push({
            name: `${cart.name} | ${settings.name} | promo "${promoCode || 'none'}" | ${fulfillmentType}`,
            cart: cart.items,
            settings: settings.doc,
            promoCode,
            fulfillmentType,
          });
        });
      });
    });
  });
  return out;
}

describe('client and server totals agree', () => {
  test.each(cases())('$name', ({ cart, settings, promoCode, fulfillmentType }) => {
    const client = pick(
      clientTotals(cart, {
        promoCode,
        fulfillmentType,
        settings: toClientSettings(settings),
      })
    );
    const server = pick(
      serverTotals(cart, { promoCode, fulfillmentType, settings })
    );
    expect(client).toEqual(server);
  });

  test('a promo larger than the subtotal never makes the total negative', () => {
    const cart = [line('cola', 2.5, 1)];
    const client = pick(
      clientTotals(cart, { promoCode: 'WELCOME5', fulfillmentType: 'delivery' })
    );
    const server = pick(
      serverTotals(cart, { promoCode: 'WELCOME5', fulfillmentType: 'delivery' })
    );
    expect(client).toEqual(server);
    expect(client.discount).toBe(2.5);
    expect(client.total).toBeGreaterThanOrEqual(0);
  });
});

describe('the two sets of pricing defaults agree', () => {
  test('tax rate, delivery fee and free-delivery threshold match', () => {
    expect(SERVER_SETTINGS.taxRate).toBe(CLIENT_SETTINGS.taxRate);
    expect(SERVER_SETTINGS.delivery.baseFee).toBe(CLIENT_SETTINGS.delivery.baseFee);
    expect(SERVER_SETTINGS.delivery.freeDeliveryThreshold).toBe(
      CLIENT_SETTINGS.delivery.freeDeliveryThreshold
    );
    expect(SERVER_SETTINGS.minOrder).toBe(CLIENT_SETTINGS.minOrder);
  });

  test('promo codes and their values match', () => {
    expect(SERVER_PROMO_CODES).toEqual(CLIENT_SETTINGS.promotions.codes);
    expect(SERVER_DEFAULT_PROMO_CODES).toEqual(SERVER_PROMO_CODES);
  });
});
