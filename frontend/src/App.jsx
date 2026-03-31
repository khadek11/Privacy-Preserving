import React, { useState, useEffect } from 'react';
import { initializeAuthToken, getAuthToken } from './api';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import RecoveryPage from './pages/RecoveryPage';
import CrossDeviceLoginPage from './pages/CrossDeviceLoginPage';
import CrossDeviceAuthPage from './pages/CrossDeviceAuthPage';
import Dashboard from './pages/Dashboard';

function App() {
  const [page, setPage] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check for cross-device auth URL parameters
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    
    if (sessionId) {
      // This is a cross-device auth request from QR code scan
      setPage('cross-device-auth');
      return;
    }

    initializeAuthToken();
    const token = getAuthToken();
    if (token) {
      setIsAuthenticated(true);
      setPage('dashboard');
    }
  }, []);

  if (isAuthenticated && page === 'dashboard') {
    return <Dashboard onLogout={() => {
      setIsAuthenticated(false);
      setPage('login');
    }} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-green-50">
      {page === 'login' && (
        <LoginPage 
          onSuccess={() => {
            setIsAuthenticated(true);
            setPage('dashboard');
          }}
          onRegierClick={() => setPage('register')}
          onRecoveryClick={() => setPage('recovery')}
          onCrossDeviceClick={() => setPage('cross-device')}
        />
      )}
      
      {page === 'register' && (
        <RegisterPage 
          onSuccess={() => {
            setIsAuthenticated(true);
            setPage('dashboard');
          }}
          onBackClick={() => setPage('login')}
        />
      )}
      
      {page === 'recovery' && (
        <RecoveryPage 
          onSuccess={() => {
            setIsAuthenticated(true);
            setPage('dashboard');
          }}
          onBackClick={() => setPage('login')}
        />
      )}
      
      {page === 'cross-device' && (
        <CrossDeviceLoginPage 
          onSuccess={() => {
            setIsAuthenticated(true);
            setPage('dashboard');
          }}
          onBackClick={() => setPage('login')}
        />
      )}

      {page === 'cross-device-auth' && (
        <CrossDeviceAuthPage
          onSuccess={() => {
            setIsAuthenticated(true);
            setPage('dashboard');
          }}
          onBackClick={() => setPage('login')}
        />
      )}
    </div>
  );
}

export default App;
