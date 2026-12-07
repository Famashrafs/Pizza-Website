// Deployment feature flags for capabilities the repository cannot switch on by
// itself.
//
// `phoneVerification` mirrors Firebase Auth's "Phone" sign-in provider. That
// provider is a project-level setting in the Firebase Console
// (Authentication → Sign-in method). Until it is enabled there, every attempt
// to send a code fails with `auth/operation-not-allowed`, so the account UI
// shows the feature as unavailable instead of a button that can only error.
//
// Enable it in both places, in this order:
//   1. Firebase Console → Authentication → Sign-in method → Phone → Enable.
//   2. Set REACT_APP_PHONE_VERIFICATION=true (see .env.example) and redeploy.
//
// The flag is read at build time (Create React App inlines REACT_APP_* values),
// so changing it needs a rebuild, not just a page refresh.
export const FEATURES = {
  phoneVerification: process.env.REACT_APP_PHONE_VERIFICATION === 'true',
};

export default FEATURES;
