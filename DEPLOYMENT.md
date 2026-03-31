# Production Deployment Guide

## Pre-Deployment Checklist

### 1. Security Review
- [ ] Change JWT_SECRET to cryptographically strong value (32+ characters)
- [ ] Update RP_ID to your actual domain (e.g., `auth.example.com`)
- [ ] Update EXPECTED_ORIGIN to HTTPS (e.g., `https://auth.example.com`)
- [ ] Review CORS policy - restrict to your domain only
- [ ] Enable Supabase Row-Level Security (RLS) on all tables
- [ ] Audit all database queries for SQL injection (Supabase SDK prevents this)
- [ ] Review React code for XSS vulnerabilities (all good)
- [ ] Setup rate limiting (recommend: ratelimit.io or similar)

### 2. Infrastructure
- [ ] Obtain SSL/TLS certificate (Let's Encrypt free option)
- [ ] Setup database backups with Supabase
- [ ] Configure CDN (CloudFront, Cloudflare, etc.)
- [ ] Setup domain and DNS records
- [ ] Configure firewall rules
- [ ] Setup uptime monitoring (e.g., UptimeRobot)

### 3. Monitoring & Logging
- [ ] Setup error tracking (e.g., Sentry, Rollbar)
- [ ] Configure application logging
- [ ] Monitor database performance
- [ ] Setup alerts for failures
- [ ] Track WebAuthn browser compatibility metrics

### 4. Testing
- [ ] Run full test suite (see TESTING.md)
- [ ] Load test (e.g., locust for backend)
- [ ] Browser compatibility test on target browsers
- [ ] Cross-device login test on actual phones/devices
- [ ] Recovery code generation test (10 codes per user)
- [ ] Zero PII verification (database audit)

---

## Deployment Platforms

### Option 1: Render (Recommended for simplicity)

**Backend Deployment**
1. Connect GitHub repo to Render
2. Create new Web Service
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn src.main:app --host 0.0.0.0 --port $PORT`
5. Set environment variables:
   ```
   SUPABASE_URL=...
   SUPABASE_KEY=...
   RP_ID=auth.yourdomain.com
   EXPECTED_ORIGIN=https://auth.yourdomain.com
   JWT_SECRET=your-strong-secret
   ```
6. Deploy

**Frontend Deployment**
1. Build: `npm run build`
2. Deploy to Netlify/Vercel with environment:
   ```
   REACT_APP_API_URL=https://api.yourdomain.com
   ```

### Option 2: AWS (More control)

**Backend (EC2 + RDS)**
1. Launch EC2 instance (t3.micro for free tier)
2. Install Python, pip, Git
3. Clone repo and install dependencies
4. Setup systemd service to run Gunicorn
5. Setup Nginx reverse proxy
6. Obtain SSL certificate from ACM
7. Point domain to ELB

**Frontend (CloudFront + S3)**
1. Build React app: `npm run build`
2. Upload to S3 bucket
3. Create CloudFront distribution
4. Attach SSL certificate
5. Point domain to CloudFront

### Option 3: Fly.io (Docker-first, global)

1. Install `flyctl` CLI
2. Create app: `flyctl app create`
3. Set secrets:
   ```bash
   flyctl secrets set SUPABASE_URL=...
   flyctl secrets set SUPABASE_KEY=...
   flyctl secrets set JWT_SECRET=...
   ```
4. Deploy: `flyctl deploy`
5. Auto-scales, auto-SSL, global CDN

---

## Environment Variable Template

### Backend (.env)
```bash
# Supabase (Required)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=sb_xxx_xxx

# WebAuthn Configuration (Required)
RP_ID=auth.yourdomain.com                      # MUST match domain
EXPECTED_ORIGIN=https://auth.yourdomain.com    # Must be HTTPS

# Security (Required - Change from defaults!)
JWT_SECRET=generate_strong_32char_random_value

# Optional
LOG_LEVEL=INFO
DATABASE_POOL_SIZE=20
```

### Frontend (.env)
```bash
# Backend API
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_ENV=production
```

---

## Post-Deployment

### 1. Verification
```bash
# Test health endpoint
curl https://api.yourdomain.com/health
# Expected: {"status": "ok"}

# Test register-options endpoint
curl -X POST https://api.yourdomain.com/auth/register-options \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser"}'
# Should return registration options (long JSON)

# Test frontend loads
curl https://yourdomain.com
# Should return React HTML
```

### 2. Database Backup Test
```sql
-- Supabase console
SELECT COUNT(*) FROM profiles;  -- Should be 0 initially
```

### 3. SSL Certificate Verification
```bash
openssl s_client -connect api.yourdomain.com:443 -servername api.yourdomain.com
# Should show valid certificate
```

### 4. Monitor Logs
- Check Render/AWS CloudWatch logs for errors
- Monitor Sentry for application errors
- Track WebAuthn failures by browser

---

## Performance Optimization

### Backend
```python
# In production, use Gunicorn with multiple workers
gunicorn src.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker

# Behind Nginx reverse proxy
# - Enable gzip compression
# - Set appropriate timeouts
# - Use keepalive connections
```

### Frontend
```bash
# Optimize build
npm run build  # Creates optimized bundle

# Enable gzip on server
# Cache static assets
# Use CDN for distribution
```

### Database
```sql
-- Indexes already created in schema.py
-- Monitor slow queries
-- Setup auto-scaling if needed
```

---

## Scaling Strategy

### Database Layer
- Supabase: Depends on plan
  - Free: 500MB storage, suitable for ~100K users
  - Pro: 8GB storage, suitable for larger scale
  - Enterprise: Custom scaling

### Backend Layer
- Stateless design allows horizontal scaling
- Deploy multiple instances behind load balancer
- Each instance: ~100 req/sec capacity
- Scale threshold: ~50 concurrent users per instance

### Frontend Layer
- Static SPA can be served from CDN
- Global distribution via CloudFront/Cloudflare
- Minimal server overhead

---

## Disaster Recovery

### Backup Strategy
1. **Database**: Auto-backup with Supabase
   - Daily backups (free tier)
   - Point-in-time recovery available
   
2. **Code**: Version control on GitHub
   - All changes tracked
   - Easy rollback to previous version
   
3. **Secrets**: Environment variables
   - Never store in code
   - Rotate API keys annually

### Failover Plan
1. **Database failure**: Supabase handles with replication
2. **Backend failure**: Deploy new instance from latest commit
3. **Frontend failure**: Serve from CDN cache
4. **DNS failure**: Update at domain registrar

### Recovery Time Objectives (RTO)
- Database: < 1 minute (Supabase automated)
- Backend: < 5 minutes (redeploy from source)
- Frontend: < 1 minute (CDN cache)
- Overall: < 5 minutes

---

## Monitoring & Alerts

### Key Metrics to Track
```
- Registration success rate (target: > 99%)
- Login success rate (target: > 99.5%)
- Authentication latency (target: < 100ms p95)
- WebAuthn browser support (track % by browser)
- PII data exposure (target: 0)
- Recovery code usage rate
- Cross-device login success rate
- Error rates by endpoint
- Database query latency
- Concurrent user count
```

### Alert Thresholds
```
- Error rate > 1% → Send Slack alert
- Response time > 500ms → Send Slack alert
- Database connection pool exhausted → Send page
- JWT validation failures spike → Send alert
- Unusual registration patterns (Sybil attack) → Send alert
```

---

## Security Hardening (Post-Deployment)

### 1. Rate Limiting
```python
# Install slowapi
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.post("/auth/register-options")
@limiter.limit("10/minute")  # 10 requests per minute per IP
async def get_register_options(username: str):
    ...
```

### 2. HTTPS Everywhere
- Redirect HTTP → HTTPS
- Set HSTS header (recommended)
- Use secure cookies

### 3. API Authentication (Future)
- Add API key authentication for integrations
- Implement OAuth2 for third-party access

### 4. Content Security Policy
```python
# Add to response headers
CSP: default-src 'self'; script-src 'self' 'unsafe-inline';
```

---

## Compliance & Standards

### FIDO2 Compliance
- ✅ Follows W3C WebAuthn standard
- ✅ Uses Relying Party ID correctly
- ✅ Validates challenge-response
- ✅ Stores credential metadata securely

### Privacy Compliance
- ✅ GDPR: No PII collected (no right to be forgotten needed)
- ✅ CCPA: No personal information stored
- ✅ HIPAA-Ready: No PHI involvement
- ✅ SOC 2: Supabase provides compliance reports

### Security Standards
- ✅ Uses cryptographic standards (SHA256)
- ✅ No weak algorithms
- ✅ Secure random number generation
- ✅ Follows OWASP Top 10 protections

---

## Rollback Procedure

If deployment has issues:

```bash
# 1. Identify the issue
fly logs --app yourapp

# 2. Revert to previous version
git revert <commit-hash>
git push

# 3. Redeploy (auto-deploys if CI/CD configured)
# Or manually: fly deploy

# 4. Verify
curl https://api.yourdomain.com/health

# 5. Notify team
# Post in Slack/teams about incident
```

---

## Maintenance Schedule

### Daily
- Monitor error rates and logs
- Check uptime monitoring
- Review security alerts

### Weekly
- Review authentication patterns
- Check for unusual activity (Sybil attacks)
- Database performance analysis

### Monthly
- Rotate JWT_SECRET
- Review and update dependencies
- Security patching
- Database cleanup (delete expired challenges/sessions)

### Quarterly
- Full security audit
- Load testing
- Disaster recovery drill
- Update documentation

### Yearly
- Penetration testing
- Architecture review
- Dependency updates
- Plan for next version

---

## Support Contacts

- **Supabase Issues**: https://supabase.com/support
- **Render Issues**: https://render.com/support
- **Let's Encrypt Issues**: https://letsencrypt.org/community/
- **WebAuthn Questions**: https://fidoalliance.org/

## Success Criteria

- ✅ Zero deployment errors
- ✅ All endpoints responding < 100ms
- ✅ Zero PII data exposure
- ✅ 99.9% uptime achieved
- ✅ Users can register, login, recover, cross-device without issues
- ✅ Browser support covers 95%+ of users
- ✅ No security vulnerabilities discovered
- ✅ Team trained on system

Once all criteria met, system is production-ready!
