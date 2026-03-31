import React, { useState, useEffect } from 'react';
import { authAPI, setAuthToken } from '../api';
import { authenticatePasskey, isWebAuthnSupported } from '../webauthn';

export default function CrossDeviceAuthPage({ onSuccess, onBackClick }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [sessionId, setSessionId] = useState('');

  useEffect(() => {
    // Extract query parameters from URL
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('session_id');
    setSessionId(sid);
  }, []);

  const handleAuthenticate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isWebAuthnSupported()) {
      setError('WebAuthn not supported on this browser');
      setLoading(false);
      return;
    }

    try {
      // Get login options
      const optionsRes = await authAPI.getLoginOptions(username);
      const authAssertion = await authenticatePasskey(optionsRes.data);
      
      // Verify the authentication
      const verifyRes = await authAPI.verifyLogin(username, authAssertion);
      
      // Store the token
      setAuthToken(verifyRes.data.token);
      
      // Notify the server that authentication succeeded
      await authAPI.authenticateCrossDevice(sessionId, username, authAssertion);
      
      // Wait a moment for the desktop to poll and receive the token
      setTimeout(() => onSuccess(), 2000);
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || 'Authentication failed';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-teal-700 mb-6">Authenticate</h2>
        <p className="text-gray-600 mb-6">
          Complete authentication on this device to sign in on your computer.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleAuthenticate}>
          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:border-teal-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-400 text-white font-semibold py-2 rounded"
          >
            {loading ? 'Authenticating...' : 'Sign In with Passkey'}
          </button>
        </form>

        <button
          onClick={onBackClick}
          className="w-full mt-4 text-teal-600 hover:underline font-semibold"
        >
          Back
        </button>
      </div>
    </div>
  );
}
