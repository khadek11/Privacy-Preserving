import React, { useState } from 'react';
import { authAPI, setAuthToken } from '../api';
import { createPasskey, isWebAuthnSupported } from '../webauthn';

export default function RegisterPage({ onSuccess, onBackClick }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isWebAuthnSupported()) {
      setError('WebAuthn not supported on this browser');
      setLoading(false);
      return;
    }

    try {
      const optionsRes = await authAPI.getRegisterOptions(username);
      const passkey = await createPasskey(optionsRes.data);
      
      const verifyRes = await authAPI.verifyRegistration(username, passkey);
      
      setRecoveryCodes(verifyRes.data.recovery_codes);
      setAuthToken(verifyRes.data.token);
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || 'Registration failed';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  if (recoveryCodes) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
          <h2 className="text-2xl font-bold text-teal-700 mb-4">Save Your Recovery Codes</h2>
          <p className="text-gray-600 mb-4">
            Store these codes in a secure location. You'll need them if you lose access to your device.
          </p>
          <div className="bg-gray-100 p-4 rounded mb-6 max-h-48 overflow-y-auto">
            {recoveryCodes.map((code, idx) => (
              <div key={idx} className="font-mono text-sm text-gray-800 mb-2">
                {code}
              </div>
            ))}
          </div>
          <button
            onClick={onSuccess}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded"
          >
            I've Saved My Codes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-teal-700 mb-6">Create Account</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister}>
          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a username"
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:border-teal-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-400 text-white font-semibold py-2 rounded"
          >
            {loading ? 'Creating Account...' : 'Create Account with Passkey'}
          </button>
        </form>

        <p className="text-center text-gray-600 mt-4">
          Already have an account?{' '}
          <button
            onClick={onBackClick}
            className="text-teal-600 hover:underline font-semibold"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
