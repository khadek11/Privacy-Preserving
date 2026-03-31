# Quick Start Guide

## Prerequisites
- Node.js 18+
- Python 3.11+
- Supabase account (free tier works)
- Modern browser with WebAuthn support

## 1. Setup Supabase

1. Go to https://supabase.com and create a new project
2. In Supabase dashboard, go to SQL Editor
3. Create a new query and run the schema from `backend/src/schema.py`
4. Copy your project URL and API key from Settings

## 2. Configure Environment

### Backend
```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```
SUPABASE_URL=your_url_from_supabase
SUPABASE_KEY=your_key_from_supabase
RP_ID=localhost
EXPECTED_ORIGIN=http://localhost:3000
JWT_SECRET=your_secret_key
```

### Frontend
```bash
cd frontend
cp .env.example .env
```

The default settings should work for local development.

## 3. Install Dependencies

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend
```bash
cd frontend
npm install
```

## 4. Run the Application

### Terminal 1 - Backend
```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
python run.py
```
Backend will start on http://localhost:8000

### Terminal 2 - Frontend
```bash
cd frontend
npm start
```
Frontend will start on http://localhost:3000

## 5. Test the Flows

1. **Registration**
   - Go to http://localhost:3000
   - Click "Create an account"
   - Enter username
   - Click "Create Account with Passkey"
   - Use your device's biometric or PIN
   - Save the recovery codes displayed

2. **Login**
   - Click "Sign in"
   - Enter your username
   - Click "Sign in with Passkey"
   - Authenticate with biometric/PIN

3. **Account Recovery**
   - Click "Lost device? Use recovery code"
   - Enter username and one recovery code
   - you'll be logged in and can register a new passkey

4. **Cross-Device Login**
   - Click "Sign in from another device"
   - A QR code will appear
   - Scan with a phone that has the passkey registered
   - Authenticate on the phone
   - Desktop will automatically sign in

## Troubleshooting

### "WebAuthn not supported"
- Use a modern browser (Chrome, Firefox, Safari, Edge)
- On Linux, ensure your browser has WebAuthn support
- Some corporate environments block WebAuthn

### Database connection errors
- Verify Supabase URL and key are correct
- Check that database tables were created successfully
- Ensure .env files are in the right directories

### CORS errors
- Backend is configured to accept http://localhost:3000
- If using different ports, update CORS setting in `src/main.py`

## Production Deployment

1. Change `EXPECTED_ORIGIN` to your actual domain
2. Change `RP_ID` to your domain
3. Use HTTPS (required for WebAuthn)
4. Use environment variables from your hosting provider
5. Enable Row-Level Security (RLS) on all Supabase tables
6. Change JWT_SECRET to a strong value
7. Consider using a load balancer and multiple backend instances

See README.md for more details.
