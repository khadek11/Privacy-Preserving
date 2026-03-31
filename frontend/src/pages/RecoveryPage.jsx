import React, { useState } from 'react';
import { authAPI, setAuthToken } from '../api';

export default function RecoveryPage({ onSuccess, onBackClick }) {
  const [username, setUsername] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRecover = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authAPI.recoverAccount(username, recoveryCode);
      setAuthToken(res.data.token);
      onSuccess();
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || 'Recovery failed';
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Recover Account</h1>
          <p className="text-gray-600 text-sm">Use your recovery code to regain access</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <p className="text-gray-700 text-sm mb-6 leading-relaxed">
            Enter your username and one of your recovery codes to regain access to your account.
          </p>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded mb-6 text-sm">
              <p className="font-medium">Error</p>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleRecover} className="space-y-5">
            <div>
              <label className="block text-gray-900 font-semibold text-sm mb-3">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your username"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-gray-900 font-semibold text-sm mb-3">
                Recovery Code
              </label>
              <input
                type="text"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX-XXXX"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 transition-colors text-sm font-mono tracking-wider"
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
                  Recovering...
                </span>
              ) : (
                'Recover Account'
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
            ← Back to login
          </button>
        </div>
      </div>
    </div>
  );
}
