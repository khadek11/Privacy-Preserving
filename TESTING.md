# Testing Guide

## Manual Testing Flows

### Test 1: Complete Registration Flow

**Expected Result**: User registers with passkey, receives recovery codes, session created

1. Start both backend and frontend
2. Navigate to http://localhost:3000
3. Click "Create an account"
4. Enter username: `testuser1`
5. System should request biometric/PIN
6. Complete authentication on your device
7. Verify recovery codes display
8. Check database: `SELECT * FROM profiles WHERE username='testuser1'`
9. Verify credential stored: `SELECT * FROM credentials WHERE user_id=(SELECT id FROM profiles WHERE username='testuser1')`
10. Verify recovery codes stored (hashed): `SELECT COUNT(*) FROM recovery_codes WHERE user_id=(SELECT id FROM profiles WHERE username='testuser1')`

**Pass**: All 10 codes stored, user created, credential saved
**Fail**: Any step fails, incomplete data in database

---

### Test 2: Login with Passkey

**Expected Result**: User logs in, receives JWT token, redirected to dashboard

1. Complete Test 1 first
2. Reload page or click "Sign in"
3. Enter username: `testuser1`
4. System should request biometric/PIN
5. Complete authentication
6. Should see "Welcome!" dashboard
7. Check token in browser localStorage: `window.localStorage.auth_token`

**Pass**: Token present, dashboard displayed
**Fail**: Login fails, invalid token, wrong page

---

### Test 3: Replay Attack Protection (Sign Counter)

**Expected Result**: Cloned key detected, login rejected

1. Get credential's current sign_count: `SELECT sign_count FROM credentials WHERE ...`
2. Manually update to 999: `UPDATE credentials SET sign_count=999 WHERE ...`
3. Try to login with passkey from Test 1
4. Should receive "Possible cloned key detected" error
5. Reset sign_count: `UPDATE credentials SET sign_count=0 WHERE ...`

**Pass**: Replay attempt rejected with 401
**Fail**: Login succeeds (security vulnerability!)

---

### Test 4: Recovery Code Flow

**Expected Result**: User uses recovery code to regain access

1. Complete Test 1 (note recovery codes from screen)
2. Delete user's credentials: `DELETE FROM credentials WHERE user_id=(SELECT id FROM profiles WHERE username='testuser1')`
3. Click "Lost device? Use recovery code"
4. Enter username: `testuser1`
5. Enter first recovery code from Test 1
6. System should log in successfully
7. Verify code marked as used: `SELECT used, used_at FROM recovery_codes WHERE code_hash='...' AND user_id=(SELECT id FROM profiles WHERE username='testuser1')`

**Pass**: User authenticated, code marked as used, can't be reused
**Fail**: Invalid recovery code, code reusable, incorrect status

---

### Test 5: Invalid Recovery Code

**Expected Result**: System rejects wrong recovery code

1. Complete Test 1
2. Click "Lost device? Use recovery code"
3. Enter username: `testuser1`
4. Enter fake code: `XXXX-XXXX-XXXX`
5. Should see "Invalid recovery code" error

**Pass**: 401 error, user not authenticated
**Fail**: User logs in (security issue), no error message

---

### Test 6: Cross-Device Login Initialization

**Expected Result**: QR code generated, session created with pending status

1. Click "Sign in from another device"
2. QR code should display
3. Check database: `SELECT * FROM cross_device_sessions WHERE status='pending'`
4. Should see session_id, challenge, created_at, expires_at

**Pass**: Session pending, QR visible, 5-min expiry set
**Fail**: No QR, no session created, wrong status

---

### Test 7: Cross-Device Authentication (Desktop → Phone)

**Expected Result**: Phone authenticates, desktop receives token

**Setup**: Two browsers/devices, one with passkey from Test 1

1. Browser A (Desktop): Click "Sign in from another device" - get QR
2. Browser B (Phone): Scan QR code with camera
3. Phone extracts session_id, challenge, origin from QR
4. Phone calls `/auth/cross-device-authenticate` with credentials
5. Desktop continuously polls `/auth/cross-device-status`
6. When phone authenticates, desktop gets token and signs in
7. Check database: `SELECT status, user_id, authenticated_at FROM cross_device_sessions WHERE status='authenticated'`

**Pass**: Desktop signs in, token received, session marked authenticated
**Fail**: Desktop stuck polling, phone auth fails, wrong data in DB

---

### Test 8: Zero PII Verification

**Expected Result**: No personal information in database

1. Complete full flow: Register → Login → Recover
2. Database audit:
   ```sql
   -- Check profiles table
   SELECT * FROM profiles;
   -- Should only have: id (UUID), username (no email/phone)
   
   -- Check credentials table
   SELECT * FROM credentials;
   -- Should only have: id, user_id, credential_id, public_key (bytes), sign_count, transports
   
   -- Check recovery_codes table
   SELECT * FROM recovery_codes;
   -- Should have: id, user_id, code_hash, salt, used, used_at, created_at
   -- NO phone or email fields
   ```
3. Search logs for PII patterns:
   - Email pattern: `\.com\|\.org\|@`
   - Phone pattern: `\d{3}-\d{3}-\d{4}\|\d{10}`
   - Personal data: `name\|age\|address`

**Pass**: Zero PII found, only functional data stored
**Fail**: Any email, phone, or personal info in DB or logs

---

### Test 9: CORS and Origin Validation

**Expected Result**: Requests from invalid origin rejected

1. Open browser console on http://localhost:9999 (different port)
2. Try to call: `fetch('http://localhost:8000/auth/login-options', ...)`
3. Should receive CORS error

**Pass**: CORS blocks invalid origin
**Fail**: Request succeeds (security issue)

---

### Test 10: Challenge Expiry

**Expected Result**: Expired challenges rejected

1. Register or login to generate challenge
2. Mark challenge as expired: `UPDATE challenges SET expires_at=NOW()-INTERVAL '1 minute' WHERE ...`
3. Try to verify with that challenge
4. Should receive "No registration/login session found" error

**Pass**: Expired challenge rejected
**Fail**: Verification succeeds (security issue)

---

## Performance Testing

### Registration Latency
- Target: < 200ms (server-side only)
- Measure from `/register-options` request to `/register-verify` response
- Exclude authenticator interaction time

### Login Latency
- Target: < 100ms
- Measure from `/login-options` request to `/login-verify` response

### Cross-Device Polling
- Desktop should check status every 1 second
- Verify not overwhelming server with requests
- Check system resources during 100 concurrent polls

---

## Browser Compatibility Testing

Test on:
- ✅ Chrome 90+ (Windows, Mac, Linux, Android)
- ✅ Firefox 87+ (all platforms)
- ✅ Safari 14+ (macOS, iOS)
- ✅ Edge 90+ (Windows, Mac)
- ❌ Internet Explorer (legacy, won't work)

Each browser needs:
1. Platform authenticator (biometric/PIN) OR
2. Security key (FIDO2 compatible)

---

## Security Testing Checklist

- [ ] No PII in database
- [ ] No PII in logs
- [ ] Challenge/response validation
- [ ] Sign counter prevents clones
- [ ] Recovery codes single-use
- [ ] Sessions expire correctly
- [ ] Cross-device challenges unique
- [ ] JWT tokens validate
- [ ] CORS restricts origins
- [ ] Rate limiting works (if implemented)
- [ ] SQL injection impossible (Supabase SDK)
- [ ] XSS prevention (React escaping)

---

## Regression Testing

After any code change, verify:
1. Registration still works
2. Login still works
3. Recovery codes still work
4. Cross-device still works
5. No new PII exposure
6. Database queries still fast
7. All error messages clear
