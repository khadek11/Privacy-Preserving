# Privacy-Preserving Online Identifiers

A FIDO2-based passwordless authentication system with zero PII collection.

## Features

- **Zero PII**: No email, phone, or personal data stored
- **Passwordless**: FIDO2/Passkey-based authentication
- **Phishing-Resistant**: Credentials cryptographically bound to origin
- **Recovery Codes**: Account recovery without email/phone
- **Cross-Device Login**: Authenticate from new devices via QR code
- **Replay Attack Protection**: Sign counter validation

## Architecture

### Backend (FastAPI)
- `/auth/register-options` - Generate registration challenge
- `/auth/register-verify` - Verify and store credential
- `/auth/login-options` - Generate authentication challenge
- `/auth/login-verify` - Verify authentication
- `/auth/recover-account` - Account recovery with recovery code
- `/auth/cross-device-init` - Initialize cross-device session
- `/auth/cross-device-authenticate` - Phone authenticates for desktop
- `/auth/cross-device-status` - Poll for session status

### Frontend (React + Tailwind)
- Registration flow with recovery code display
- Login with passkey
- Account recovery interface
- Cross-device login with QR code scanning
- Session management

### Database (Supabase PostgreSQL)
- `profiles` - User accounts (username only)
- `credentials` - WebAuthn public keys
- `challenges` - Temporary challenge storage
- `recovery_codes` - Hashed recovery codes
- `cross_device_sessions` - Cross-device login sessions

## Setup

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt




python run.py
```

Backend runs on `http://localhost:8000`

### Frontend
```bash
cd frontend
npm install

cp .env.example .env

npm start
```

Frontend runs on `http://localhost:3000`

## Database Setup

1. Create a Supabase project at https://supabase.com
2. Run the SQL from `backend/src/schema.py` in Supabase SQL Editor
3. Add credentials to `.env` files

## Security Notes

- Change JWT_SECRET in production
- Use HTTPS in production (required for WebAuthn)
- Update RP_ID to your domain
- Enable Row-Level Security (RLS) on all tables
- Implement rate limiting on auth endpoints

## Testing

### Manual Flow Testing
1. Register new account → verify recovery codes displayed
2. Login with saved passkey → verify session token
3. Logout and recover → use recovery code → re-register
4. Cross-device → generate QR → scan with phone → authenticate

### Browser Compatibility
- Chrome 67+
- Firefox 60+
- Safari 13+
- Edge 18+

Requires platform authenticator or security key.
