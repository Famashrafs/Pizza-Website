// Phone verification availability.
//
// The Firebase "Phone" provider is a project-level switch the repository cannot
// flip, so the service refuses to start a doomed request and the UI asks this
// first. The flag is read from REACT_APP_PHONE_VERIFICATION at build time.

jest.mock('../firebase', () => ({ auth: { currentUser: { uid: 'cust-1' } } }));

const ORIGINAL_FLAG = process.env.REACT_APP_PHONE_VERIFICATION;

function loadPhoneAuth() {
  jest.resetModules();
  return require('./phoneAuth');
}

afterEach(() => {
  if (ORIGINAL_FLAG === undefined) {
    delete process.env.REACT_APP_PHONE_VERIFICATION;
  } else {
    process.env.REACT_APP_PHONE_VERIFICATION = ORIGINAL_FLAG;
  }
});

describe('isPhoneVerificationAvailable', () => {
  it('is off when the deployment flag is unset', () => {
    delete process.env.REACT_APP_PHONE_VERIFICATION;
    expect(loadPhoneAuth().isPhoneVerificationAvailable()).toBe(false);
  });

  it('is off for any value other than the literal "true"', () => {
    process.env.REACT_APP_PHONE_VERIFICATION = '1';
    expect(loadPhoneAuth().isPhoneVerificationAvailable()).toBe(false);
  });

  it('is on when the flag is "true"', () => {
    process.env.REACT_APP_PHONE_VERIFICATION = 'true';
    expect(loadPhoneAuth().isPhoneVerificationAvailable()).toBe(true);
  });
});

describe('sendPhoneVerificationCode', () => {
  it('refuses with the provider error instead of calling Firebase when disabled', async () => {
    delete process.env.REACT_APP_PHONE_VERIFICATION;
    const { sendPhoneVerificationCode } = loadPhoneAuth();

    await expect(sendPhoneVerificationCode('+201000000000')).rejects.toMatchObject({
      code: 'auth/operation-not-allowed',
    });
  });
});
