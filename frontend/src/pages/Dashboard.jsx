import React from 'react';

export default function Dashboard({ onLogout }) {
  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    onLogout();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto flex justify-between items-center px-4 py-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Privacy Auth</h1>
            <p className="text-xs text-gray-500">Secure Authentication</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-gray-900 hover:bg-gray-800 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
          >
            Sign Out
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto py-12 px-4">
        {/* Welcome Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-bold text-gray-900 mb-3">Welcome</h2>
            <p className="text-gray-600 text-lg">You are securely authenticated</p>
          </div>

          {/* Security Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 text-center">
              <h3 className="font-semibold text-gray-900 mb-2">Privacy First</h3>
              <p className="text-sm text-gray-600">No personal data stored or tracked</p>
            </div>

            <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 text-center">
              
              <h3 className="font-semibold text-gray-900 mb-2">No Passwords</h3>
              <p className="text-sm text-gray-600">Passkeys secure your account</p>
            </div>

            <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 text-center">
              <h3 className="font-semibold text-gray-900 mb-2">Phishing Resistant</h3>
              <p className="text-sm text-gray-600">Cryptographically secure</p>
            </div>
          </div>
        </div>

        {/* Security Info Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Security at a Glance</h3>
          <div className="space-y-3">
            <div className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span className="text-gray-700">Your credentials are stored securely on your device</span>
            </div>
            <div className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span className="text-gray-700">We never store your passwords or biometric data</span>
            </div>
            <div className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span className="text-gray-700">Recovery codes allow account recovery without a device</span>
            </div>
            <div className="flex items-start">
              <span className="text-green-600 font-bold mr-3">✓</span>
              <span className="text-gray-700">Cross-device authentication works securely via QR codes</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
