import React from 'react';

export default function Dashboard({ onLogout }) {
  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    onLogout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-green-50">
      <nav className="bg-white shadow">
        <div className="max-w-4xl mx-auto flex justify-between items-center p-4">
          <h1 className="text-2xl font-bold text-teal-700">Privacy Auth</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded"
          >
            Log Out
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h2 className="text-3xl font-bold text-teal-700 mb-4">Welcome!</h2>
          
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">You are securely authenticated.</h3>
            <div className="bg-green-50 border border-green-200 rounded p-4 mb-4">
              <p className="text-green-800">
                ✓ Zero Personal Information Stored
              </p>
              <p className="text-green-800">
                ✓ Passwordless Authentication
              </p>
              <p className="text-green-800">
                ✓ Phishing-Resistant Credentials
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
