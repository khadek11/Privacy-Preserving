# System Architecture

## Data Flow Diagram

```
┌─────────────┐
│   Browser   │
│  (React)    │
└──────┬──────┘
       │
       │ HTTP/REST on port 3000
       │
       ├──────────────────┐
       │                  │
   [Options]         [Verify]
       │                  │
   Challenge         Assertion
   + RP_ID          + Signature
       │                  │
       ▼                  ▼
┌─────────────────────────────────┐
│    FastAPI Server (8000)        │
├─────────────────────────────────┤
│ /auth/register-options          │
│ /auth/register-verify           │
│ /auth/login-options             │
│ /auth/login-verify              │
│ /auth/recover-account           │
│ /auth/cross-device-*            │
└──────────────────┬──────────────┘
                   │
                   │ SQL
                   │
                   ▼
        ┌──────────────────┐
        │ Supabase (PG)    │
        ├──────────────────┤
        │ profiles         │
        │ credentials      │
        │ challenges       │
        │ recovery_codes   │
        │ cross_device_*   │
        └──────────────────┘
```

## Registration Flow

```
1. User enters username → /auth/register-options
   └─ Generate: challenge, user_id (random UUID)
   └─ Store: challenge in DB
   └─ Return: registration options (JSON)

2. Browser calls navigator.credentials.create(options)
   └─ Authenticator prompts for biometric/PIN
   └─ Generates: public key, credential ID, signed challenge
   └─ Returns: attestation (optional)

3. Post attestation → /auth/register-verify
   └─ Validate: challenge matches, signature valid
   └─ Store: credential_id, public_key, sign_count=0
   └─ Generate: 10 recovery codes (hashed)
   └─ Create: JWT token
   └─ Return: token + plaintext recovery codes

4. Frontend shows recovery codes (one-time display)
   └─ User saves/prints/stores them
   └─ After acknowledgement → Dashboard
```

## Login Flow

```
1. User enters username → /auth/login-options
   └─ Fetch: list of user's credential IDs
   └─ Generate: challenge
   └─ Store: challenge in DB
   └─ Return: authentication options

2. Browser calls navigator.credentials.get(options)
   └─ Authenticator prompts for biometric/PIN
   └─ Signs challenge with stored private key
   └─ Returns: signed assertion

3. Post assertion → /auth/login-verify
   └─ Validate: challenge matches
   └─ Validate: signature matches public key
   └─ Validate: sign_count > previous (replay protection)
   └─ Update: sign_count += 1
   └─ Create: JWT token
   └─ Return: token → Dashboard
```

## Recovery Flow

```
1. User enters username + recovery code → /auth/recover-account
   └─ Fetch: user by username
   └─ Fetch: all unused recovery codes for user
   
2. For each code hash in DB:
   └─ SHA256(input_code + salt) == code_hash?
   └─ If yes → mark as used, create token
   └─ If no → 401 Unauthorized

3. User logs in successfully
   └─ Must register new passkey
   └─ Old credentials NOT revoked (fallback available)
```

## Cross-Device Login Flow (Desktop → Phone)

```
Desktop Browser:
1. Click "Sign in from another device" → /auth/cross-device-init
   └─ Generate: session_id (UUID), challenge
   └─ Create: cross_device_session (status=pending)
   └─ Build: QR payload = {session_id, challenge, origin, rp_id}
   └─ Return: QR code (JSON string encoded)

2. Display QR code
   └─ Start polling: /auth/cross-device-status/{session_id}
   └─ Poll every 1 second

Phone Browser:
3. Scan QR code
   └─ Extract: session_id, challenge, origin, rp_id
   └─ User enters username
   └─ Calls: /auth/cross-device-authenticate
       └─ Fetch: user by username
       └─ Get session: confirms status=pending
       └─ Call: navigator.credentials.get()
       └─ Prompt: fingerprint/PIN
       └─ Sign challenge with private key
       └─ POST: session_id, username, signed assertion

Backend:
4. /auth/cross-device-authenticate endpoint
   └─ Validate: signature matches stored public key
   └─ Validate: sign_count increment (replay protection)
   └─ Update: cross_device_session.status=authenticated
   └─ Update: cross_device_session.user_id=...

Desktop:
5. Continue polling /auth/cross-device-status/{session_id}
   └─ Receives: status=authenticated, token=JWT
   └─ Store token in localStorage
   └─ Redirect to Dashboard

Result: User signed in on desktop with phone credentials
```

## Security Boundaries

```
┌─────────────────────────────────────────────────────┐
│              PUBLIC INTERNET                        │
│  (No trust, HTTPS required in prod)                 │
└──────────────────┬──────────────────────────────────┘
                   │
                   │ CORS verified
                   │ Origin checked
                   ▼
┌─────────────────────────────────────────────────────┐
│           PRIVATE BACKEND (Localhost)               │
│  FastAPI server validates all input                 │
│  Database layer enforces constraints                │
└──────────────────┬──────────────────────────────────┘
                   │
                   │ Row-Level Security (RLS)
                   │ SQL injection prevented (Supabase SDK)
                   ▼
┌─────────────────────────────────────────────────────┐
│         SUPABASE DATABASE (Encrypted)               │
│  Credentials stored encrypted                       │
│  Recovery codes stored as hashes only               │
│  No plaintext passwords or personal data            │
└─────────────────────────────────────────────────────┘
```

## Key Security Properties

### Zero PII
- `profiles` table: only `id` (UUID), `username`
- No email, phone, IP, device info, location, etc.
- Recovery codes generated locally, not sent to server
- Only plaintext shown once to user

### Phishing Resistance
- Credentials cryptographically bound to `RP_ID`
- Browser enforces origin matching
- Authenticator validates domain in certificate
- Credential cannot be used on different domain

### Replay Attack Prevention
- Sign counter increments on each use
- Server validates: `new_count > stored_count`
- Cloned keys detected and session terminated
- Prevents attacker from reusing old signatures

### No Password Storage
- No passwords to leak
- No salting/hashing needed
- No dictionary attacks possible
- User-proof against brute force (authenticator rate-limits)

### Session Security
- JWT tokens with expiry (24 hours default)
- Challenges expire after 10 minutes
- Cross-device sessions expire after 5 minutes
- Public key cryptography only (no shared secrets)

## Scalability Considerations

### Database (Supabase)
- Profiles: indexed on username (unique)
- Credentials: indexed on user_id, credential_id
- Challenges: auto-cleanup via expires_at trigger
- Recovery codes: indexed on user_id
- Cross-device sessions: indexed on status, auto-cleanup

### Backend
- Stateless (can run multiple instances)
- Fast endpoints (mostly lookups + signature verification)
- No long-running connections
- Load balancer friendly

### Frontend
- Single Page Application (SPA)
- All state in localStorage/React state
- Offline-first capable (store challenge locally)
- No persistent connections

## Storage Breakdown

| Table | Row Size | Expected Rows | Lifetime |
|-------|----------|---------------|----------|
| profiles | ~80B | 10K-100K | Forever |
| credentials | ~300B | 10K-200K | Forever |
| challenges | ~200B | 1K | 10 min |
| recovery_codes | ~150B | 100K | Forever |
| cross_device_sessions | ~250B | 100 | 5 min |

**Total for 10K users**: ~5MB (minimal)
**Supabase free tier**: 500MB, suitable for testing 100K+ users
