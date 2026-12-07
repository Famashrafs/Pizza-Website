import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import App from './App';

// Guest order tracking at the page level.
//
// A guest checks out with no account, so the order is opened by the
// high-entropy token the checkout response delivered once. The tracking page
// (/orders/:id) resolves that token from the link or from the device-local
// record written at checkout, and asks for a sign-in when it has neither
// instead of pretending the order does not exist.

jest.mock('./services/db');
const db = require('./services/db');

let authListener = null;

jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: (_auth, cb) => {
    authListener = cb;
    return () => {
      authListener = null;
    };
  },
  updateProfile: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  sendEmailVerification: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  reauthenticateWithPopup: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
  deleteUser: jest.fn(),
  EmailAuthProvider: { credential: jest.fn() },
  GoogleAuthProvider: jest.fn(),
  signInWithPopup: jest.fn(),
  setPersistence: jest.fn(),
  browserLocalPersistence: {},
  browserSessionPersistence: {},
  signInAnonymously: jest.fn(async () => ({
    user: { uid: 'anon-guest-1', isAnonymous: true },
  })),
  getRedirectResult: jest.fn(),
}));

jest.mock('./firebase', () => ({
  auth: { currentUser: null },
  default: {},
}));

// The page reads through the orderGateway; its Jest mock runs the real
// server-side order core (token hashing + verification).
jest.mock('./services/orderGateway');

const sha256 = (value) =>
  require('crypto').createHash('sha256').update(value).digest('hex');

const ORDER_ID = 'ORD-ABC123';
const TOKEN = 'guest-token-abcdefghijklmnopqrstuvwxyz012345';

function goTo(path) {
  window.history.pushState({}, '', path);
}

async function resolveAuth(user) {
  await waitFor(() => expect(authListener).toBeTruthy());
  await act(async () => {
    await authListener(user);
  });
}

function seedOrder(overrides = {}) {
  db.__setDocs({
    [`orders/${ORDER_ID}`]: {
      id: ORDER_ID,
      restaurantId: 'restaurant-pizza-demo',
      customerId: 'anon-guest-1',
      customerType: 'guest',
      orderStatus: 'preparing',
      fulfillmentType: 'delivery',
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      subtotal: 20,
      deliveryFee: 3.99,
      tax: 1.6,
      total: 25.59,
      customer: {
        fullName: 'Test Instinct',
        email: 'guest@example.com',
        phone: '+201000000000',
      },
      address: { street: '1 Test Street', city: 'Cairo', phone: '+201000000000' },
      items: [
        { id: 'p1__line', productId: 'p1', name: 'Margherita', qty: 1, price: 20, lineTotal: 20 },
      ],
      createdAt: '2025-01-01T00:00:00.000Z',
      ...overrides,
    },
  });
}

function storeDeviceOrder(record) {
  localStorage.setItem(
    'last-order',
    JSON.stringify({ orderId: ORDER_ID, ...record, placedAt: '2025-01-01T00:00:00.000Z' })
  );
}

beforeEach(() => {
  db.__reset();
  localStorage.clear();
  authListener = null;
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('a guest opens the tracking page from the device that placed the order', async () => {
  seedOrder({ guestTokenHash: sha256(TOKEN) });
  storeDeviceOrder({ token: TOKEN });
  goTo(`/orders/${ORDER_ID}`);

  render(<App />);
  await resolveAuth({ uid: 'anon-guest-1', isAnonymous: true });

  // The order itself renders: id, status and the tracker, not a login wall.
  expect(await screen.findByText(ORDER_ID)).toBeInTheDocument();
  expect(screen.getAllByText(/TRACK ORDER/i).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Sign in to track this order/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Order not found/i)).not.toBeInTheDocument();
});

test('the token in the link also opens the order (another device)', async () => {
  seedOrder({ guestTokenHash: sha256(TOKEN) });
  goTo(`/orders/${ORDER_ID}?token=${TOKEN}`);

  render(<App />);
  await resolveAuth(null);

  expect(await screen.findByText(ORDER_ID)).toBeInTheDocument();
});

test('a guest without a token is asked to sign in, never shown "not found"', async () => {
  seedOrder({ guestTokenHash: sha256(TOKEN) });
  goTo(`/orders/${ORDER_ID}`);

  render(<App />);
  await resolveAuth({ uid: 'anon-guest-1', isAnonymous: true });

  expect(await screen.findByText(/Sign in to track this order/i)).toBeInTheDocument();
  expect(screen.queryByText(/Order not found/i)).not.toBeInTheDocument();
});

test('a wrong token never exposes the order', async () => {
  seedOrder({ guestTokenHash: sha256(TOKEN) });
  storeDeviceOrder({ token: `${TOKEN}tampered` });
  goTo(`/orders/${ORDER_ID}`);

  render(<App />);
  await resolveAuth({ uid: 'anon-guest-1', isAnonymous: true });

  expect(await screen.findByText(/Order not found/i)).toBeInTheDocument();
});

test('a signed-in customer still opens their own order', async () => {
  seedOrder({ customerId: 'cust-1', customerType: 'customer', guestTokenHash: undefined });
  goTo(`/orders/${ORDER_ID}`);

  render(<App />);
  await resolveAuth({ uid: 'cust-1', email: 'cust@example.com' });

  expect(await screen.findByText(ORDER_ID)).toBeInTheDocument();
});

test('a signed-in customer cannot open somebody else’s order', async () => {
  seedOrder({ customerId: 'someone-else', customerType: 'customer' });
  goTo(`/orders/${ORDER_ID}`);

  render(<App />);
  await resolveAuth({ uid: 'cust-1', email: 'cust@example.com' });

  expect(await screen.findByText(/Order not found/i)).toBeInTheDocument();
});

test('the guest confirmation page links to the tracking page', async () => {
  seedOrder({ guestTokenHash: sha256(TOKEN) });
  storeDeviceOrder({ token: TOKEN });
  goTo('/order-confirmation');

  render(<App />);
  await resolveAuth({ uid: 'anon-guest-1', isAnonymous: true });

  expect(await screen.findByText(/Order confirmed/i)).toBeInTheDocument();
  const trackLinks = screen.getAllByRole('link', { name: /Track Order/i });
  expect(
    trackLinks.some((link) => link.getAttribute('href') === `/orders/${ORDER_ID}`)
  ).toBe(true);
});
