import React, { useState } from 'react';
import { Clipboard } from 'lucide-react';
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
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          {/* Header Section */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Save Recovery Codes</h1>
            <p className="text-gray-600 text-sm">Store these codes in a safe place</p>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <p className="text-gray-700 text-sm mb-6 leading-relaxed">
              Store these codes in a secure location. You'll need them if you lose access to your device.
            </p>
            
            <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 mb-6 max-h-64 overflow-y-auto">
              <div className="space-y-3">
                {recoveryCodes.map((code, idx) => (
                  <div key={idx} className="font-mono text-sm text-gray-900 bg-white rounded px-3 py-2 flex items-center justify-between">
                    <span>{code}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(code);
                      }}
                      title="Copy code"
                      className="text-gray-400 hover:text-gray-600 ml-2 transition-colors"
                    >
                      <Clipboard size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            
            <button
              onClick={onSuccess}
              className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              I've Saved My Codes
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
          <p className="text-gray-600 text-sm">Get started with passwordless security</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded mb-6 text-sm">
              <p className="font-medium">Error</p>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="block text-gray-900 font-semibold text-sm mb-3">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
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
                  Creating Account...
                </span>
              ) : (
                'Create Account with Passkey'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
          </div>

          {/* Security Benefits */}
          <div className="space-y-2 text-sm text-gray-700">
            <p className="flex items-center">
              <span className="mr-2">✓</span> No password to remember
            </p>
            <p className="flex items-center">
              <span className="mr-2">✓</span> Resistant to phishing
            </p>
            <p className="flex items-center">
              <span className="mr-2">✓</span> Recovery codes provided
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center">
          <p className="text-gray-600 text-sm">
            Already have an account?{' '}
            <button
              onClick={onBackClick}
              className="text-gray-900 hover:text-gray-700 font-semibold underline"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
