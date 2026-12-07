import {
  computeProfileCompletion,
  getFirstIncomplete,
  normalizeAccount,
} from './accountService';
import { PROFILE_COMPLETION_CRITERIA } from './accountService';

// The dashboard reads the customer name from `normalizeAccount`, which exposes
// it as `name` (Firebase displayName, else the Firestore profile). Completion
// used to look only at `displayName`, so a customer who had already typed a
// name still saw "Add your full name" and a percentage that could never reach
// 100.

beforeEach(() => {
  localStorage.clear();
});

const authUser = (overrides = {}) => ({
  uid: 'cust-1',
  displayName: '',
  email: 'cust@example.com',
  photoURL: '',
  emailVerified: true,
  ...overrides,
});

describe('profile completion counts the name', () => {
  it('marks the name complete when the account carries a name', () => {
    const account = normalizeAccount(
      'cust-1',
      authUser({ displayName: 'Fam Ashraf' }),
      { role: 'customer', email: 'cust@example.com' }
    );

    const { items } = computeProfileCompletion(account);
    const nameItem = items.find((item) => item.key === 'name');
    expect(nameItem.complete).toBe(true);
  });

  it('accepts the Firestore profile name when Firebase has no display name', () => {
    const account = normalizeAccount('cust-1', authUser(), {
      role: 'customer',
      name: 'Fam Ashraf',
      email: 'cust@example.com',
    });

    expect(account.name).toBe('Fam Ashraf');
    expect(getFirstIncomplete(account)?.key).not.toBe('name');
  });

  it('leaves the name incomplete when there is genuinely no name', () => {
    const account = normalizeAccount('cust-1', authUser(), {
      role: 'customer',
      email: 'cust@example.com',
    });

    expect(computeProfileCompletion(account).items[0].complete).toBe(false);
    expect(getFirstIncomplete(account)?.key).toBe('name');
  });

  it('reaches 100% once every field is present', () => {
    localStorage.setItem(
      'addresses-cust-1',
      JSON.stringify([{ id: 'a1', label: 'Home', fields: { street: '1 Test St' } }])
    );
    const account = normalizeAccount(
      'cust-1',
      authUser({ displayName: 'Fam Ashraf', photoURL: 'https://example.com/a.png' }),
      { role: 'customer', email: 'cust@example.com', phone: '+201000000000' }
    );

    expect(computeProfileCompletion(account).percent).toBe(100);
    expect(getFirstIncomplete(account)).toBeNull();
  });

  it('still scores a fresh account with nothing filled in at 0%', () => {
    const account = normalizeAccount('cust-1', authUser({ email: '' }), null);
    expect(computeProfileCompletion(account).percent).toBe(0);
  });

  it('keeps one criterion per account field', () => {
    expect(PROFILE_COMPLETION_CRITERIA.map((c) => c.key)).toEqual([
      'name',
      'email',
      'photo',
      'phone',
      'address',
    ]);
  });
});
