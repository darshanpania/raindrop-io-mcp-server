# Security Guide

Comprehensive security documentation for Raindrop MCP Server deployment and operation.

## Table of Contents

- [Overview](#overview)
- [Security Architecture](#security-architecture)
- [SSL/TLS Configuration](#ssltls-configuration)
- [Security Headers](#security-headers)
- [Authentication & Authorization](#authentication--authorization)
- [Rate Limiting](#rate-limiting)
- [Environment Security](#environment-security)
- [Network Security](#network-security)
- [Container Security](#container-security)
- [API Security](#api-security)
- [Monitoring & Logging](#monitoring--logging)
- [Incident Response](#incident-response)
- [Security Checklist](#security-checklist)
- [Vulnerability Disclosure](#vulnerability-disclosure)

---

## Overview

This document outlines security best practices, configurations, and procedures for deploying and operating the Raindrop MCP Server securely in production environments.

### Security Principles

1. **Defense in Depth** - Multiple layers of security controls
2. **Least Privilege** - Minimal permissions required
3. **Secure by Default** - Secure configuration out-of-the-box
4. **Fail Secure** - Graceful degradation with security maintained
5. **Regular Updates** - Keep dependencies current

---

## Security Architecture

### Architecture Layers

```
┌─────────────────────────────────────────────┐
│         Internet / External Users           │
└────────────────┬────────────────────────────┘
                 │
┌────────────────▼────────────────────────────┐
│   Cloudflare / WAF / DDoS Protection        │
│   - Rate limiting                            │
│   - Bot protection                           │
│   - SSL/TLS termination                      │
└────────────────┬────────────────────────────┘
                 │
┌────────────────▼────────────────────────────┐
│   Nginx Reverse Proxy                       │
│   - Security headers                         │
│   - Request validation                       │
│   - SSL/TLS re-encryption                    │
│   - Access logging                           │
└────────────────┬────────────────────────────┘
                 │
┌────────────────▼────────────────────────────┐
│   Docker Container (Non-root)               │
│   - Application isolation                    │
│   - Resource limits                          │
│   - Network restrictions                     │
└────────────────┬────────────────────────────┘
                 │
┌────────────────▼────────────────────────────┐
│   Raindrop MCP Server                       │
│   - Input validation                         │
│   - Rate limiting                            │
│   - Secure logging                           │
│   - Error handling                           │
└────────────────┬────────────────────────────┘
                 │
┌────────────────▼────────────────────────────┐
│   Raindrop.io API (External)                │
│   - Bearer token authentication              │
│   - HTTPS only                               │
└─────────────────────────────────────────────┘
```

---

## SSL/TLS Configuration

### Let's Encrypt Setup

#### Automatic Certificate Issuance

```bash
# Install Certbot
sudo apt update
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate (automatic Nginx config)
sudo certbot --nginx -d raindrop.darshanpania.me

# Follow prompts:
# 1. Enter email for renewal notifications
# 2. Agree to Terms of Service
# 3. Choose to redirect HTTP to HTTPS (recommended)
```

#### Manual Certificate Configuration

```bash
# Stop Nginx temporarily
sudo systemctl stop nginx

# Obtain certificate
sudo certbot certonly --standalone \
  -d raindrop.darshanpania.me \
  --preferred-challenges http \
  --agree-tos \
  --email security@darshanpania.me \
  --no-eff-email

# Start Nginx
sudo systemctl start nginx
```

### SSL/TLS Best Practices

#### Nginx SSL Configuration

Create `/etc/nginx/snippets/ssl-params.conf`:

```nginx
# SSL Protocol and Ciphers
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384';
ssl_prefer_server_ciphers off;

# SSL Session
ssl_session_timeout 1d;
ssl_session_cache shared:SSL:50m;
ssl_session_tickets off;

# OCSP Stapling
ssl_stapling on;
ssl_stapling_verify on;
resolver 8.8.8.8 8.8.4.4 valid=300s;
resolver_timeout 5s;

# Diffie-Hellman Parameters
ssl_dhparam /etc/nginx/dhparam.pem;
```

Generate DH parameters:
```bash
sudo openssl dhparam -out /etc/nginx/dhparam.pem 4096
```

#### Complete SSL Virtual Host

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name raindrop.darshanpania.me;

    # SSL Certificates
    ssl_certificate /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem;
    ssl_trusted_certificate /etc/letsencrypt/live/raindrop.darshanpania.me/chain.pem;

    # Include SSL parameters
    include snippets/ssl-params.conf;

    # Security Headers (see next section)
    include snippets/security-headers.conf;

    # Additional configuration...
}
```

### Certificate Renewal

#### Auto-Renewal Configuration

Certbot automatically sets up renewal. Verify:

```bash
# Check renewal timer
sudo systemctl status certbot.timer

# Test renewal (dry run)
sudo certbot renew --dry-run

# Manual renewal if needed
sudo certbot renew
```

#### Renewal Hook

Create `/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh`:

```bash
#!/bin/bash
systemctl reload nginx
```

Make executable:
```bash
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
```

### Certificate Monitoring

Monitor certificate expiration:

```bash
#!/bin/bash
# /usr/local/bin/check-ssl-expiry.sh

DOMAIN="raindrop.darshanpania.me"
ALERT_DAYS=30

EXPIRY_DATE=$(echo | openssl s_client -servername $DOMAIN -connect $DOMAIN:443 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
CURRENT_EPOCH=$(date +%s)
DAYS_UNTIL_EXPIRY=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

if [ $DAYS_UNTIL_EXPIRY -lt $ALERT_DAYS ]; then
    echo "WARNING: SSL certificate expires in $DAYS_UNTIL_EXPIRY days!"
    # Send alert (email, Slack, etc.)
fi
```

---

## Security Headers

### Comprehensive Security Headers

Create `/etc/nginx/snippets/security-headers.conf`:

```nginx
# HSTS (HTTP Strict Transport Security)
# Force HTTPS for 1 year, including subdomains
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

# X-Frame-Options
# Prevent clickjacking attacks
add_header X-Frame-Options "SAMEORIGIN" always;

# X-Content-Type-Options
# Prevent MIME type sniffing
add_header X-Content-Type-Options "nosniff" always;

# X-XSS-Protection
# Enable XSS protection (legacy browsers)
add_header X-XSS-Protection "1; mode=block" always;

# Referrer-Policy
# Control referrer information
add_header Referrer-Policy "strict-origin-when-cross-origin" always;

# Content-Security-Policy
# Restrict resource loading
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self';" always;

# Permissions-Policy (formerly Feature-Policy)
# Control browser features
add_header Permissions-Policy "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()" always;

# X-Permitted-Cross-Domain-Policies
# Restrict Adobe Flash and PDF cross-domain requests
add_header X-Permitted-Cross-Domain-Policies "none" always;

# Remove sensitive server information
server_tokens off;
more_clear_headers Server;
```

### Test Security Headers

```bash
# Using curl
curl -I https://raindrop.darshanpania.me

# Using online tools
# https://securityheaders.com/
# https://observatory.mozilla.org/
```

### Application-Level Headers

In `src/index.ts`, add for HTTP responses:

```typescript
const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'",
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
};
```

---

## Authentication & Authorization

### Raindrop.io API Token Security

#### Token Storage Best Practices

**DO:**
- ✅ Store in environment variables
- ✅ Use secrets management (Docker secrets, AWS Secrets Manager, etc.)
- ✅ Rotate tokens regularly (every 90 days)
- ✅ Use separate tokens for dev/staging/prod
- ✅ Limit token scope if possible

**DON'T:**
- ❌ Commit tokens to version control
- ❌ Log tokens in application logs
- ❌ Share tokens via insecure channels
- ❌ Store in plain text configuration files
- ❌ Use same token across environments

#### Environment Variable Security

```bash
# Secure .env file permissions
chmod 600 .env
chown raindrop:raindrop .env

# Verify permissions
ls -la .env
# Should show: -rw------- 1 raindrop raindrop
```

#### Docker Secrets (Production)

```yaml
# docker-compose.yml
version: '3.8'

services:
  raindrop-mcp:
    image: raindrop-mcp-remote:latest
    secrets:
      - raindrop_api_token
    environment:
      - RAINDROP_API_TOKEN_FILE=/run/secrets/raindrop_api_token

secrets:
  raindrop_api_token:
    external: true
```

Create secret:
```bash
echo "your-api-token" | docker secret create raindrop_api_token -
```

#### Token Validation

In application code:

```typescript
function validateApiToken(token: string): boolean {
  // Check token format
  if (!token || token.length < 32) {
    return false;
  }
  
  // Check token pattern (if known)
  const tokenPattern = /^[a-zA-Z0-9\-_]+$/;
  if (!tokenPattern.test(token)) {
    return false;
  }
  
  return true;
}
```

### MCP Endpoint Security

#### Authentication Methods

For MCP servers exposed via HTTP (optional):

**1. API Key Authentication**

```typescript
const authenticateRequest = (req: Request): boolean => {
  const apiKey = req.headers['x-api-key'];
  const validKeys = process.env.VALID_API_KEYS?.split(',') || [];
  
  return validKeys.includes(apiKey);
};
```

**2. Bearer Token Authentication**

```typescript
const authenticateBearer = (req: Request): boolean => {
  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    return false;
  }
  
  const token = authHeader.substring(7);
  return verifyJWT(token);
};
```

**3. mTLS (Mutual TLS)**

For production deployments requiring strong authentication:

```nginx
server {
    listen 443 ssl http2;
    server_name raindrop.darshanpania.me;

    # Client certificate authentication
    ssl_client_certificate /etc/nginx/ssl/ca.crt;
    ssl_verify_client on;
    ssl_verify_depth 2;

    # Rest of configuration...
}
```

---

## Rate Limiting

### Nginx Rate Limiting

Add to `/etc/nginx/nginx.conf`:

```nginx
http {
    # Define rate limit zones
    limit_req_zone $binary_remote_addr zone=general:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=api:10m rate=5r/s;
    limit_req_zone $binary_remote_addr zone=burst:10m rate=20r/s;
    
    # Connection limits
    limit_conn_zone $binary_remote_addr zone=addr:10m;
}
```

In server block:

```nginx
server {
    # Apply rate limiting
    limit_req zone=api burst=10 nodelay;
    limit_conn addr 10;
    
    location / {
        proxy_pass http://localhost:3000;
    }
    
    location /api/ {
        limit_req zone=api burst=5;
        proxy_pass http://localhost:3000;
    }
}
```

### Application-Level Rate Limiting

Install rate limiter:
```bash
npm install express-rate-limit
```

In application:

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
```

### Cloudflare Rate Limiting

If using Cloudflare:

1. Navigate to Security → WAF → Rate limiting rules
2. Create rule:
   - **If**: Hostname equals raindrop.darshanpania.me
   - **When rate exceeds**: 100 requests per minute
   - **Then**: Block for 1 hour
   - **Also**: Challenge (CAPTCHA)

---

## Environment Security

### Secure Environment Variables

#### .env File Security

```bash
# Create .env with secure permissions
touch .env
chmod 600 .env

# Add to .gitignore
echo ".env" >> .gitignore
```

#### Environment Variable Validation

```typescript
import { z } from 'zod';

const EnvSchema = z.object({
  RAINDROP_API_TOKEN: z.string().min(32, 'API token too short'),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug', 'trace']),
  PORT: z.string().regex(/^\d+$/).transform(Number).refine(n => n > 0 && n < 65536),
  ALLOWED_ORIGINS: z.string().optional(),
  ENABLE_RATE_LIMIT: z.string().transform(s => s === 'true').default('true'),
});

function validateEnvironment() {
  try {
    return EnvSchema.parse(process.env);
  } catch (error) {
    console.error('Environment validation failed:', error);
    process.exit(1);
  }
}
```

#### Secrets Management

**AWS Secrets Manager:**

```typescript
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

async function getSecret(secretName: string): Promise<string> {
  const client = new SecretsManagerClient({ region: 'us-east-1' });
  const response = await client.send(
    new GetSecretValueCommand({ SecretId: secretName })
  );
  return response.SecretString!;
}

// Usage
const apiToken = await getSecret('raindrop-api-token');
```

**HashiCorp Vault:**

```typescript
import vault from 'node-vault';

const client = vault({
  endpoint: process.env.VAULT_ADDR,
  token: process.env.VAULT_TOKEN,
});

const { data } = await client.read('secret/data/raindrop');
const apiToken = data.data.api_token;
```

---

## Network Security

### Firewall Configuration

#### UFW (Uncomplicated Firewall)

```bash
# Default policies
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH (change port if customized)
sudo ufw allow 22/tcp

# Allow HTTP and HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow from specific IP only (optional)
sudo ufw allow from 203.0.113.0/24 to any port 22

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status verbose
```

#### iptables Rules

```bash
#!/bin/bash
# /etc/iptables/rules.v4

# Flush existing rules
iptables -F
iptables -X
iptables -Z

# Default policies
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT ACCEPT

# Allow loopback
iptables -A INPUT -i lo -j ACCEPT

# Allow established connections
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT

# Allow SSH (rate limited)
iptables -A INPUT -p tcp --dport 22 -m state --state NEW -m recent --set
iptables -A INPUT -p tcp --dport 22 -m state --state NEW -m recent --update --seconds 60 --hitcount 4 -j DROP
iptables -A INPUT -p tcp --dport 22 -j ACCEPT

# Allow HTTP/HTTPS
iptables -A INPUT -p tcp --dport 80 -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT

# Log dropped packets
iptables -A INPUT -m limit --limit 5/min -j LOG --log-prefix "iptables denied: " --log-level 7

# Save rules
iptables-save > /etc/iptables/rules.v4
```

### Network Segmentation

For complex deployments:

```yaml
# docker-compose.yml with network isolation
version: '3.8'

services:
  raindrop-mcp:
    networks:
      - backend
    
  nginx:
    networks:
      - frontend
      - backend

networks:
  frontend:
    driver: bridge
  backend:
    driver: bridge
    internal: true  # No external access
```

---

## Container Security

### Docker Security Best Practices

#### Non-Root User

Already implemented in Dockerfile:

```dockerfile
# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Switch to non-root user
USER nodejs
```

#### Read-Only Filesystem

```yaml
# docker-compose.yml
services:
  raindrop-mcp:
    read_only: true
    tmpfs:
      - /tmp
      - /var/run
```

#### Security Options

```yaml
services:
  raindrop-mcp:
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE  # Only if needed
```

#### Resource Limits

```yaml
services:
  raindrop-mcp:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
          pids: 100
        reservations:
          memory: 256M
```

### Container Scanning

#### Scan for Vulnerabilities

```bash
# Install Trivy
wget https://github.com/aquasecurity/trivy/releases/latest/download/trivy_Linux-64bit.tar.gz
tar zxvf trivy_Linux-64bit.tar.gz
sudo mv trivy /usr/local/bin/

# Scan image
trivy image raindrop-mcp-remote:latest

# Scan with severity filter
trivy image --severity HIGH,CRITICAL raindrop-mcp-remote:latest

# Generate report
trivy image --format json --output scan-report.json raindrop-mcp-remote:latest
```

#### Docker Bench Security

```bash
# Run security audit
docker run --rm --net host --pid host --userns host --cap-add audit_control \
  -e DOCKER_CONTENT_TRUST=$DOCKER_CONTENT_TRUST \
  -v /var/lib:/var/lib \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /usr/lib/systemd:/usr/lib/systemd \
  -v /etc:/etc --label docker_bench_security \
  docker/docker-bench-security
```

---

## API Security

### Input Validation

```typescript
import { z } from 'zod';

// Define schemas for all inputs
const SearchBookmarksSchema = z.object({
  query: z.string().min(1).max(500),
  collectionId: z.number().int().positive().optional(),
});

const CreateBookmarkSchema = z.object({
  url: z.string().url(),
  title: z.string().min(1).max(1000),
  tags: z.array(z.string()).optional(),
  note: z.string().max(5000).optional(),
  collectionId: z.number().int().optional(),
});

// Validate inputs
function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`Validation failed: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw error;
  }
}
```

### Error Handling

```typescript
class SecureError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly isOperational: boolean = true
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Don't expose internal errors
function sanitizeError(error: Error): object {
  if (error instanceof SecureError && error.isOperational) {
    return {
      error: error.message,
      statusCode: error.statusCode,
    };
  }
  
  // Generic error for unexpected issues
  return {
    error: 'An internal error occurred',
    statusCode: 500,
  };
}
```

### Request Logging (Sanitized)

```typescript
function sanitizeLogData(data: any): any {
  const sensitive = ['password', 'token', 'apiKey', 'secret', 'authorization'];
  const sanitized = { ...data };
  
  for (const key in sanitized) {
    if (sensitive.some(s => key.toLowerCase().includes(s))) {
      sanitized[key] = '[REDACTED]';
    }
  }
  
  return sanitized;
}

logger.info('Request received', sanitizeLogData({
  method: req.method,
  path: req.path,
  headers: req.headers,
}));
```

---

## Monitoring & Logging

### Security Logging

#### What to Log

**DO Log:**
- Authentication attempts (success/failure)
- Authorization failures
- Input validation failures
- Rate limit violations
- Unusual request patterns
- Certificate renewals
- Configuration changes
- Error rates

**DON'T Log:**
- API tokens
- Passwords
- Sensitive user data
- Full request/response bodies (unless necessary)

#### Structured Logging

```typescript
interface SecurityEvent {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'critical';
  event: string;
  ip?: string;
  userId?: string;
  action?: string;
  resource?: string;
  result: 'success' | 'failure';
  details?: Record<string, any>;
}

function logSecurityEvent(event: SecurityEvent): void {
  logger.log({
    ...event,
    timestamp: event.timestamp || new Date().toISOString(),
    type: 'security',
  });
}

// Usage
logSecurityEvent({
  level: 'warn',
  event: 'rate_limit_exceeded',
  ip: req.ip,
  action: 'api_request',
  result: 'failure',
  details: { endpoint: req.path },
});
```

### Security Monitoring

#### Failed Authentication Monitoring

```bash
#!/bin/bash
# /usr/local/bin/monitor-auth-failures.sh

LOG_FILE="/var/log/auth.log"
THRESHOLD=5
TIME_WINDOW=300  # 5 minutes

# Count failed attempts
FAILED_ATTEMPTS=$(grep "Failed" $LOG_FILE | \
  awk -v window=$TIME_WINDOW '{
    if (systime() - mktime(substr($0,1,15)) < window) print
  }' | wc -l)

if [ $FAILED_ATTEMPTS -ge $THRESHOLD ]; then
    echo "ALERT: $FAILED_ATTEMPTS failed authentication attempts detected!"
    # Send alert
fi
```

#### Intrusion Detection (fail2ban)

```ini
# /etc/fail2ban/jail.local

[nginx-http-auth]
enabled = true
port = http,https
logpath = /var/log/nginx/error.log
maxretry = 3
findtime = 600
bantime = 3600

[nginx-noscript]
enabled = true
port = http,https
filter = nginx-noscript
logpath = /var/log/nginx/access.log
maxretry = 6

[nginx-badbots]
enabled = true
port = http,https
filter = nginx-badbots
logpath = /var/log/nginx/access.log
maxretry = 2

[nginx-noproxy]
enabled = true
port = http,https
filter = nginx-noproxy
logpath = /var/log/nginx/access.log
maxretry = 2
```

### Log Aggregation

For production, use centralized logging:

**ELK Stack (Elasticsearch, Logstash, Kibana)**

```yaml
# docker-compose.yml
services:
  raindrop-mcp:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
        labels: "service,environment"
    labels:
      service: "raindrop-mcp"
      environment: "production"
```

**Forwarding to external service:**

```bash
# Using Fluentd
docker run -d \
  --name fluentd \
  -p 24224:24224 \
  -v /var/log:/var/log \
  fluent/fluentd
```

---

## Incident Response

### Incident Response Plan

#### 1. Detection

Monitor for:
- Unusual traffic patterns
- Failed authentication attempts
- Unexpected errors
- Resource exhaustion
- SSL certificate issues

#### 2. Containment

```bash
# Block malicious IP
sudo ufw deny from 203.0.113.100

# Rate limit specific user
# In Nginx config:
limit_req_zone $malicious_user zone=blocked:10m rate=1r/m;

# Temporarily disable service if needed
docker-compose stop raindrop-mcp
```

#### 3. Investigation

```bash
# Check access logs
sudo tail -f /var/log/nginx/access.log | grep "suspicious_pattern"

# Check container logs
docker-compose logs --tail=1000 raindrop-mcp | grep ERROR

# Check system logs
sudo journalctl -u docker -since "1 hour ago"
```

#### 4. Remediation

- Rotate compromised credentials
- Apply security patches
- Update firewall rules
- Deploy fixes

#### 5. Recovery

```bash
# Restore from backup if needed
cd /opt/raindrop-mcp-remote
git pull origin main
docker-compose build --no-cache
docker-compose up -d
```

#### 6. Post-Incident

- Document incident
- Update security measures
- Review and improve monitoring
- Communicate with stakeholders

### Emergency Contacts

Create `SECURITY-CONTACTS.md`:

```markdown
# Security Contacts

## Security Team
- Email: security@darshanpania.me
- Emergency Phone: [REDACTED]

## Escalation
1. First Responder: [Name]
2. Security Lead: [Name]
3. CTO/Technical Lead: [Name]

## External Resources
- Hosting Provider: [Contact]
- DNS Provider: [Contact]
- SSL Certificate Authority: Let's Encrypt
```

---

## Security Checklist

### Pre-Deployment

- [ ] All environment variables configured
- [ ] API tokens rotated and secured
- [ ] SSL certificates obtained
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Firewall rules configured
- [ ] Container running as non-root
- [ ] Log monitoring setup
- [ ] Backup system configured
- [ ] Incident response plan documented

### Regular Maintenance (Weekly)

- [ ] Review access logs for anomalies
- [ ] Check SSL certificate expiry
- [ ] Verify backup integrity
- [ ] Review security alerts
- [ ] Check for failed authentication attempts

### Regular Maintenance (Monthly)

- [ ] Update Docker base images
- [ ] Update Node.js dependencies
- [ ] Review and rotate API tokens (if needed)
- [ ] Audit user access
- [ ] Test incident response procedures
- [ ] Review and update security policies

### Security Audit (Quarterly)

- [ ] Full dependency security scan
- [ ] Penetration testing
- [ ] SSL/TLS configuration review
- [ ] Access control audit
- [ ] Log retention policy review
- [ ] Disaster recovery test

---

## Vulnerability Disclosure

### Reporting Security Issues

If you discover a security vulnerability, please follow these steps:

1. **Do NOT** open a public GitHub issue
2. Email: security@darshanpania.me
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

### Response Timeline

- **24 hours**: Initial response
- **72 hours**: Preliminary assessment
- **7 days**: Fix development and testing
- **14 days**: Security patch release

### Disclosure Policy

- Vulnerabilities will be disclosed after a fix is available
- Credit given to reporters (unless anonymity requested)
- CVE numbers assigned for critical issues

---

## Security Resources

### Tools

- **SSL Testing**: https://www.ssllabs.com/ssltest/
- **Security Headers**: https://securityheaders.com/
- **Observatory**: https://observatory.mozilla.org/
- **Docker Security**: https://github.com/docker/docker-bench-security
- **Vulnerability Scanning**: https://github.com/aquasecurity/trivy

### Documentation

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CIS Docker Benchmark](https://www.cisecurity.org/benchmark/docker)
- [Mozilla SSL Configuration Generator](https://ssl-config.mozilla.org/)
- [Let's Encrypt Documentation](https://letsencrypt.org/docs/)

### Security Standards

- ISO 27001 - Information Security Management
- PCI DSS - Payment Card Industry Data Security Standard
- SOC 2 - Service Organization Control 2
- GDPR - General Data Protection Regulation

---

## Conclusion

Security is an ongoing process, not a one-time setup. Regularly review and update security measures, stay informed about new vulnerabilities, and maintain a security-first mindset.

**Remember:**
- Keep software updated
- Monitor logs regularly
- Rotate credentials periodically
- Test backups and recovery procedures
- Document everything
- Stay paranoid (in a good way)

For questions or concerns, contact: security@darshanpania.me

---

**Last Updated:** 2026-01-10  
**Version:** 1.0.0  
**Maintainer:** Darshan Pania
