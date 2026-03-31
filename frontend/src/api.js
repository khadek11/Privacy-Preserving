import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const authAPI = {
  getRegisterOptions: (username) =>
    api.post('/auth/register-options', { username }),

  verifyRegistration: (username, registrationData) =>
    api.post('/auth/register-verify', {
      username,
      registration_data: registrationData,
    }),

  getLoginOptions: (username) =>
    api.post('/auth/login-options', { username }),

  verifyLogin: (username, authData) =>
    api.post('/auth/login-verify', {
      username,
      auth_data: authData,
    }),

  recoverAccount: (username, recoveryCode) =>
    api.post('/auth/recover-account', {
      username,
      recovery_code: recoveryCode,
    }),

  initCrossDeviceLogin: () =>
    api.post('/auth/cross-device-init'),

  authenticateCrossDevice: (sessionId, username, authData) =>
    api.post('/auth/cross-device-authenticate', {
      session_id: sessionId,
      username,
      auth_data: authData,
    }),

  checkCrossDeviceStatus: (sessionId) =>
    api.get(`/auth/cross-device-status/${sessionId}`),
};

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('auth_token', token);
  } else {
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem('auth_token');
  }
};

export const getAuthToken = () => localStorage.getItem('auth_token');

export const initializeAuthToken = () => {
  const token = getAuthToken();
  if (token) {
    setAuthToken(token);
  }
};
