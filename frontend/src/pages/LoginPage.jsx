import React, { useState } from 'react';
import { authAPI, setAuthToken } from '../api';
import { authenticatePasskey, isWebAuthnSupported } from '../webauthn';

export default function LoginPage({ onSuccess, onRegierClick, onRecoveryClick, onCrossDeviceClick }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isWebAuthnSupported()) {
      setError('WebAuthn not supported on this browser');
      setLoading(false);
      return;
    }

    try {
      const optionsRes = await authAPI.getLoginOptions(username);
      const assertion = await authenticatePasskey(optionsRes.data);
      
      const verifyRes = await authAPI.verifyLogin(username, assertion);
      
      setAuthToken(verifyRes.data.token);
      onSuccess();
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || 'Login failed';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-teal-700 mb-6">Welcome Back</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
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
            {loading ? 'Signing In...' : 'Sign In with Passkey'}
          </button>
        </form>

        <div className="mt-6 space-y-2">
          <button
            onClick={onCrossDeviceClick}
            className="w-full text-teal-600 hover:underline font-semibold"
          >
            Sign in from another device
          </button>
          <button
            onClick={onRecoveryClick}
            className="w-full text-orange-600 hover:underline font-semibold"
          >
            Lost device? Use recovery code
          </button>
        </div>

        <p className="text-center text-gray-600 mt-6">
          New here?{' '}
          <button
            onClick={onRegierClick}
            className="text-teal-600 hover:underline font-semibold"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}
