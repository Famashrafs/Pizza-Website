import React from 'react';
import { render, screen } from '@testing-library/react';
import PhoneVerification from './PhoneVerification';

// Phone verification depends on Firebase's "Phone" sign-in provider, which is a
// Console-side switch (see src/config/features.js). While it is off the section
// must say so instead of offering a button that can only fail with
// auth/operation-not-allowed.

jest.mock('../../firebase', () => ({ auth: { currentUser: null } }));

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ updateProfileData: jest.fn() }),
}));

jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

describe('PhoneVerification when the provider is not enabled', () => {
  it('explains that verification is unavailable and offers no send button', () => {
    render(
      <PhoneVerification account={{ phone: '+201000000000', phoneVerified: false }} />
    );

    expect(
      screen.getByText(/Phone verification isn't available in this deployment yet/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /send verification code/i })
    ).not.toBeInTheDocument();
    // The saved number is still shown; only verification is unavailable.
    expect(screen.getByText('+201000000000')).toBeInTheDocument();
  });

  it('still shows a number verified earlier as verified', () => {
    render(
      <PhoneVerification account={{ phone: '+201000000000', phoneVerified: true }} />
    );

    expect(screen.getByText(/Verified/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Phone verification isn't available/i)
    ).not.toBeInTheDocument();
  });
});
