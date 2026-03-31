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
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Sign In Securely</h1>
          <p className="text-gray-600 text-sm">Scan QR code on another device</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded mb-6 text-sm">
              <p className="font-medium">Error</p>
              <p>{error}</p>
            </div>
          )}

          {status === 'authenticated' && (
            <div className="bg-green-50 border-l-4 border-green-500 text-green-800 px-4 py-3 rounded mb-6 text-sm">
              <p className="font-medium">✓ Signed In</p>
              <p>Redirecting to your dashboard...</p>
            </div>
          )}

          <div className="text-center mb-6">
            <p className="text-gray-700 text-sm font-medium mb-6">
              {status === 'waiting'
                ? 'Scan this QR code with your phone to complete sign-in'
                : 'Authentication received!'}
            </p>

            {!qrDataUrl && loading && (
              <div className="flex justify-center py-8">
                <div className="inline-block animate-spin h-10 w-10 border-4 border-gray-300 border-t-gray-900 rounded-full"></div>
              </div>
            )}

            {qrDataUrl && (
              <div className="bg-gray-50 p-6 rounded-xl border-2 border-gray-200 inline-block">
                <img src={qrDataUrl} alt="QR Code" className="w-auto" />
              </div>
            )}
          </div>

          {/* Instructions */}
          {qrDataUrl && status === 'waiting' && (
            <div className="bg-blue-50 border-l-4 border-blue-500 text-blue-900 px-4 py-3 rounded mb-6 text-xs">
              <p className="font-medium mb-2">How to sign in:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs">
                <li>Open your phone's camera or QR scanner</li>
                <li>Point at the QR code above</li>
                <li>Tap the link to authenticate</li>
              </ol>
            </div>
          )}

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
