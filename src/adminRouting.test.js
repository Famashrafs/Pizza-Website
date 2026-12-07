import React from 'react';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import App from './App';

// --- Firebase is fully mocked: these exercises exercise the real routing +
//     auth-context logic against the in-memory Firestore mock instead of a
//     live Firebase project. ------------------------------------------------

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

// Profiles and restaurant records live in the mocked Firestore, exactly like a
// signed-up account would be found there in production.
function seedUser(uid, profile) {
  db.__setDocs({
    [`users/${uid}`]: {
      uid,
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
      ...profile,
    },
  });
}

function seedRestaurant(restaurant) {
  db.__setDocs({ [`restaurants/${restaurant.id}`]: restaurant });
}

function goTo(path) {
  window.history.pushState({}, '', path);
}

// Resolves the auth state exactly once the AuthProvider has subscribed.
async function resolveAuth(user) {
  await waitFor(() => expect(authListener).toBeTruthy());
  await act(async () => {
    await authListener(user);
  });
}

beforeEach(() => {
  db.__reset();
  localStorage.clear();
  authListener = null;
  goTo('/');
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Signs in through the real login form. The mocked firebase/auth module resolves
// by publishing the auth state, exactly like Firebase does after a credential
// sign-in, so the routing decision runs against the Firestore profile.
async function signInThroughForm(email, password, user, buttonName) {
  const { signInWithEmailAndPassword } = require('firebase/auth');
  signInWithEmailAndPassword.mockImplementation(async () => {
    await act(async () => {
      await authListener(user);
    });
    return { user };
  });

  fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: buttonName }));
}

test('a checking-authentication state is shown before the profile resolves', async () => {
  goTo('/admin');
  render(<App />);

  expect(screen.getByText(/Checking authentication/i)).toBeInTheDocument();

  await resolveAuth(null);
});

test('anonymous user visiting /admin is redirected to the admin login', async () => {
  goTo('/admin');
  render(<App />);
  await resolveAuth(null);

  // Signed-out visitors are pointed at the dedicated ADMIN login, not the
  // customer login chooser, so the owner path stays explicit.
  await waitFor(() => expect(window.location.pathname).toBe('/admin/login'));
});

test('owner sees a Dashboard entry in the account menu; customer does not', async () => {
  seedUser('owner-1', { role: 'restaurant_owner', email: 'owner@example.com' });
  const owner = render(<App />);
  await resolveAuth({ uid: 'owner-1', email: 'owner@example.com' });

  // The nav groups the account actions behind the avatar menu; opening it
  // reveals the owner-only Dashboard entry.
  const ownerMenuButton = await screen.findByRole('button', { name: /owner/i });
  fireEvent.click(ownerMenuButton);
  expect(
    await screen.findByRole('menuitem', { name: /Dashboard/i })
  ).toBeInTheDocument();
  owner.unmount();

  db.__reset();
  authListener = null;
  seedUser('cust-1', { role: 'customer', email: 'cust@example.com' });
  render(<App />);
  await resolveAuth({ uid: 'cust-1', email: 'cust@example.com' });
  const customerMenuButton = await screen.findByRole('button', { name: /cust/i });
  fireEvent.click(customerMenuButton);
  expect(
    screen.queryByRole('menuitem', { name: /Dashboard/i })
  ).not.toBeInTheDocument();
});

test('admin login is reachable while signed out, but public admin registration is not', async () => {
  goTo('/admin/login');
  const loginView = render(<App />);
  await resolveAuth(null);
  await waitFor(() =>
    expect(screen.getByText(/Restaurant Admin/i)).toBeInTheDocument()
  );
  loginView.unmount();

  // There is no public owner/admin self-service registration any more: the
  // obsolete /admin/register route was removed.
  authListener = null;
  goTo('/admin/register');
  render(<App />);
  await resolveAuth(null);
  expect(
    screen.queryByText(/Create Restaurant Admin Account/i)
  ).not.toBeInTheDocument();
  expect(screen.queryByText(/Restaurant Name/i)).not.toBeInTheDocument();
});

test('logged-in customer visiting /admin is redirected to /account', async () => {
  seedUser('cust-1', { role: 'customer', email: 'cust@example.com' });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'cust-1', email: 'cust@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/account'));
});

test('restaurant owner visiting /admin reaches the dashboard', async () => {
  seedUser('owner-1', {
    role: 'restaurant_owner',
    restaurantId: 'restaurant-pizza-demo',
    restaurantIds: { 'restaurant-pizza-demo': true },
    email: 'owner@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'owner-1', email: 'owner@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  // The dashboard (not a blank screen / not the denial screen) rendered.
  await waitFor(() => expect(screen.getAllByText(/Dashboard/i).length).toBeGreaterThan(0));
  expect(screen.queryByText(/RESTRICTED AREA/i)).not.toBeInTheDocument();
});

test('owner refreshing /admin stays on the dashboard (profile rehydrated)', async () => {
  seedUser('owner-1', {
    role: 'restaurant_owner',
    restaurantId: 'restaurant-pizza-demo',
    restaurantIds: { 'restaurant-pizza-demo': true },
    email: 'owner@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-1',
  });
  goTo('/admin');
  const first = render(<App />);
  await resolveAuth({ uid: 'owner-1', email: 'owner@example.com' });
  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  first.unmount();

  // Simulate a hard refresh: fresh mount, same URL + persisted profile.
  authListener = null;
  render(<App />);
  await resolveAuth({ uid: 'owner-1', email: 'owner@example.com' });
  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
});

test('legacy owner with no Firestore profile is recovered via the restaurant ownerId', async () => {
  // Account predates the migration: Firebase Auth exists, no `users/{uid}` doc.
  // The restaurant document is the only authority.
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-legacy-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'owner-legacy-1', email: 'old.owner@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  const profile = db.__getDocs()['users/owner-legacy-1'];
  expect(profile).toBeTruthy();
  expect(profile.role).toBe('restaurant_owner');
  expect(profile.restaurantId).toBe('restaurant-pizza-demo');
  expect(profile.restaurantIds['restaurant-pizza-demo']).toBe(true);
});

test('signed-in user with no owned restaurant is NOT granted admin access', async () => {
  // No profile doc, no restaurant with ownerId == uid → stays a customer.
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'plain-1', email: 'plain@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/account'));
});

test('ownership is never granted from a restaurant owned by someone else', async () => {
  // The restaurant exists but belongs to another uid — permission is denied
  // regardless of what any legacy client data might claim.
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'other-owner',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'impostor-1', email: 'impostor@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/account'));
  expect(db.__getDocs()['users/impostor-1']).toBeUndefined();
});

test('existing owner profile missing restaurant identity is repaired', async () => {
  // Post-migration profile exists with the owner role but the restaurant
  // identity was never written — the owned restaurant restores it.
  seedUser('owner-partial-1', {
    role: 'restaurant_owner',
    email: 'owner.partial@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-partial-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'owner-partial-1', email: 'owner.partial@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  const profile = db.__getDocs()['users/owner-partial-1'];
  expect(profile.role).toBe('restaurant_owner');
  expect(profile.restaurantId).toBe('restaurant-pizza-demo');
  expect(profile.restaurantIds['restaurant-pizza-demo']).toBe(true);
});

test('a customer role is never silently promoted by recovery', async () => {
  // Inconsistent data: restaurants/<id>.ownerId == uid but users/<uid>.role is
  // customer. The profile must NOT be overwritten (rules forbid client role
  // changes too) — the conflict is logged for manual review.
  seedUser('cust-but-owned-1', {
    role: 'customer',
    email: 'odd@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'cust-but-owned-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'cust-but-owned-1', email: 'odd@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/account'));
  const profile = db.__getDocs()['users/cust-but-owned-1'];
  expect(profile.role).toBe('customer');
  expect(profile.restaurantId).toBeUndefined();
});

test('ambiguous ownership resolves deterministically to the deployment restaurant', async () => {
  // No profile doc, but the uid owns two restaurants — recovery must prefer
  // the active deployment restaurant instead of picking arbitrarily.
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-multi-1',
  });
  seedRestaurant({
    id: 'rest-other-1',
    name: 'Other Branch',
    ownerId: 'owner-multi-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'owner-multi-1', email: 'multi@example.com' });

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  expect(db.__getDocs()['users/owner-multi-1'].restaurantId).toBe(
    'restaurant-pizza-demo'
  );
});

test('an owner signing in through the ADMIN login form lands on the dashboard', async () => {
  // The role lives in Firestore, never in localStorage: routing on the stored
  // (absent) role sent every owner to /account instead of /admin.
  seedUser('owner-form-1', {
    role: 'restaurant_owner',
    restaurantId: 'restaurant-pizza-demo',
    restaurantIds: { 'restaurant-pizza-demo': true },
    name: 'Owner Form',
    email: 'owner.form@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-form-1',
  });
  goTo('/admin/login');
  render(<App />);
  await resolveAuth(null);

  await signInThroughForm('owner.form@example.com', 'secret123', {
    uid: 'owner-form-1',
    email: 'owner.form@example.com',
    displayName: 'Owner Form',
  }, /^Admin Login$/);

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
});

test('a customer signing in through the customer login form stays out of the dashboard', async () => {
  seedUser('cust-form-1', { role: 'customer', email: 'cust.form@example.com' });
  goTo('/login/customer');
  render(<App />);
  await resolveAuth(null);

  await signInThroughForm('cust.form@example.com', 'secret123', {
    uid: 'cust-form-1',
    email: 'cust.form@example.com',
  }, /^Customer Login$/);

  await waitFor(() => expect(window.location.pathname).toBe('/account'));
});

test('a failed profile read is reported instead of silently passing as a customer', async () => {
  // An unreachable/denied database must be visible: it used to be swallowed and
  // the account silently looked like a customer, with the dashboard unreachable
  // and no explanation anywhere. Ownership recovery cannot run either, because
  // the restaurants query fails as well.
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest
    .spyOn(db.default, 'getDoc')
    .mockRejectedValueOnce(Object.assign(new Error('backend unreachable'), {
      code: 'unavailable',
    }));

  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-broken-1',
  });
  goTo('/admin');
  render(<App />);
  await resolveAuth({ uid: 'owner-broken-1', email: 'broken@example.com' });

  // No access: the role could not be verified …
  await waitFor(() => expect(window.location.pathname).toBe('/account'));
  // … but the reason is now reported instead of being absorbed.
  expect(
    warn.mock.calls.some((call) =>
      call.some((arg) => typeof arg === 'string' && arg.includes('Could not read users/'))
    )
  ).toBe(true);
  expect(
    warn.mock.calls.some((call) =>
      call.some((arg) => typeof arg === 'string' && arg.includes('unavailable'))
    )
  ).toBe(true);
});
// The admin login used to fail in silence: signing in with a customer account
// left the form filled, showed no message and (because the redirect target was
// the same URL) did nothing visible. The role mismatch now has to be stated in
// the card, not only in a transient toast.
test('a customer signing in at /admin/login is told why it failed', async () => {
  seedUser('cust-1', { role: 'customer', email: 'cust@example.com' });
  goTo('/admin/login');
  render(<App />);
  await resolveAuth(null);

  await waitFor(() =>
    expect(screen.getByText(/Restaurant Admin/i)).toBeInTheDocument()
  );

  await signInThroughForm(
    'cust@example.com',
    'secret123',
    { uid: 'cust-1', email: 'cust@example.com' },
    /Admin Login/i
  );

  const messages = await screen.findAllByText(/This is a customer account/i);
  expect(messages.length).toBeGreaterThan(0);
  // The attempt stays on the admin login page; the dashboard is never shown.
  expect(window.location.pathname).toBe('/admin/login');
  expect(screen.queryByText(/RESTRICTED AREA/i)).not.toBeInTheDocument();
});

test('a valid owner signing in at /admin/login reaches the dashboard', async () => {
  seedUser('owner-1', {
    role: 'restaurant_owner',
    restaurantId: 'restaurant-pizza-demo',
    restaurantIds: { 'restaurant-pizza-demo': true },
    email: 'owner@example.com',
  });
  seedRestaurant({
    id: 'restaurant-pizza-demo',
    name: 'Demo Pizza',
    ownerId: 'owner-1',
  });
  goTo('/admin/login');
  render(<App />);
  await resolveAuth(null);

  await waitFor(() =>
    expect(screen.getByText(/Restaurant Admin/i)).toBeInTheDocument()
  );

  await signInThroughForm(
    'owner@example.com',
    'secret123',
    { uid: 'owner-1', email: 'owner@example.com' },
    /Admin Login/i
  );

  await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  expect(screen.queryByText(/This is a customer account/i)).not.toBeInTheDocument();
});
