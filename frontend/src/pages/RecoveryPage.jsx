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
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-orange-600 mb-6">Recover Account</h2>
        <p className="text-gray-600 mb-4">
          Enter your username and one of your recovery codes to regain access.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleRecover}>
          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username"
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">
              Recovery Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX"
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:border-orange-500 font-mono"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-semibold py-2 rounded"
          >
            {loading ? 'Recovering...' : 'Recover Account'}
          </button>
        </form>

        <button
          onClick={onBackClick}
          className="w-full mt-4 text-teal-600 hover:underline font-semibold"
        >
          Back to login
        </button>
      </div>
    </div>
  );
}
