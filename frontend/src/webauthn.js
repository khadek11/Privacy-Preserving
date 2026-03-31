import {
  startRegistration,
  startAuthentication,
} from '@simplewebauthn/browser';

export const createPasskey = async (registrationOptions) => {
  const attResp = await startRegistration(registrationOptions);
  return attResp;
};

export const authenticatePasskey = async (authenticationOptions) => {
  const assertion = await startAuthentication(authenticationOptions);
  return assertion;
};

export const isBrowser = () => {
  return typeof window !== 'undefined';
};

export const isWebAuthnSupported = () => {
  if (!isBrowser()) return false;
  return (
    window.PublicKeyCredential !== undefined &&
    navigator.credentials !== undefined &&
    navigator.credentials.create !== undefined &&
    navigator.credentials.get !== undefined
  );
};
