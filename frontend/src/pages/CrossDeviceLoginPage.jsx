import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { authAPI, setAuthToken } from '../api';

export default function CrossDeviceLoginPage({ onSuccess, onBackClick }) {
  const [sessionId, setSessionId] = useState();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('waiting');

  useEffect(() => {
    const initSession = async () => {
      setLoading(true);
      try {
        const res = await authAPI.initCrossDeviceLogin();
        setSessionId(res.data.session_id);
        
        // Create a URL with query parameters for the second device
        // Use window.location.protocol + host to preserve the actual IP/domain used to access this page
        const baseUrl = `${window.location.protocol}//${window.location.host}`;
        const authUrl = `${baseUrl}/cross-device-auth?session_id=${res.data.session_id}&challenge=${res.data.challenge}&origin=${encodeURIComponent(res.data.origin)}&rp_id=${res.data.rp_id}`;
        const qr = await QRCode.toDataURL(authUrl);
        setQrDataUrl(qr);
      } catch (err) {
        setError('Failed to initialize session');
      } finally {
        setLoading(false);
      }
    };

    initSession();
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await authAPI.checkCrossDeviceStatus(sessionId);
        
        if (res.data.status === 'authenticated') {
          setStatus('authenticated');
          setAuthToken(res.data.token);
          setTimeout(() => onSuccess(), 1500);
        }
      } catch (err) {
        // Poll continues even on error
      }
    }, 1000);

    return () => clearInterval(pollInterval);
  }, [sessionId, onSuccess]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-teal-700 mb-2">Sign in from Another Device</h2>
        <p className="text-gray-600 mb-6">
          Scan this QR code with your phone to sign in.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {status === 'authenticated' && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            Signed in successfully!
          </div>
        )}

        {!qrDataUrl && loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin h-8 w-8 border-4 border-teal-600 border-t-transparent rounded-full"></div>
          </div>
        )}

        {qrDataUrl && (
          <div className="flex justify-center mb-6">
            <img src={qrDataUrl} alt="QR Code" className="border-4 border-gray-300 rounded" />
          </div>
        )}

        <div className="text-center mb-4">
          <p className="text-sm text-gray-600">
            {status === 'waiting' ? 'Waiting for authentication...' : ''}
            {status === 'authenticated' ? 'Authentication received!' : ''}
          </p>
        </div>

        <button
          onClick={onBackClick}
          className="w-full text-teal-600 hover:underline font-semibold"
        >
          Back to login
        </button>
      </div>
    </div>
  );
}
