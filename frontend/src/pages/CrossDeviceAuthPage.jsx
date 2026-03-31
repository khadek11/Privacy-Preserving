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
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Authenticate</h1>
          <p className="text-gray-600 text-sm">Complete sign-in on this device</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded mb-6 text-sm">
              <p className="font-medium">Error</p>
              <p>{error}</p>
            </div>
          )}

          <p className="text-gray-700 text-sm mb-6 leading-relaxed">
            Complete authentication on this device to sign in on your computer.
          </p>

          <form onSubmit={handleAuthenticate} className="space-y-5">
            <div>
              <label className="block text-gray-900 font-semibold text-sm mb-3">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors duration-200"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                  Authenticating...
                </span>
              ) : (
                'Sign In with Passkey'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
          </div>

          {/* Back Button */}
          <button
            onClick={onBackClick}
            className="w-full text-gray-700 hover:text-gray-900 font-medium text-sm py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ← Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
