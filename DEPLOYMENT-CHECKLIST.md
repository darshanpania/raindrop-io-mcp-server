# Deployment Checklist

Complete checklist for deploying Raindrop MCP Server to production at `raindrop.darshanpania.me`.

## Pre-Deployment

### 1. Server Preparation

- [ ] Server provisioned (Ubuntu 20.04+, 1GB+ RAM, 10GB+ disk)
- [ ] Server IP address noted: `___.___.___. ___`
- [ ] SSH access configured with key-based authentication
- [ ] Root or sudo access confirmed

### 2. Credentials & Access

- [ ] Raindrop.io account created
- [ ] Raindrop.io API token obtained from: https://app.raindrop.io/settings/integrations
- [ ] API token saved securely: `________________________________`
- [ ] Domain access confirmed (darshanpania.me)
- [ ] Email for SSL notifications: `________________________`

### 3. Local Setup

- [ ] Repository cloned locally
- [ ] Node.js 18+ installed
- [ ] Docker and Docker Compose installed
- [ ] Scripts made executable: `chmod +x scripts/*.sh`

## Server Setup

### 4. Initial Server Configuration

```bash
# Copy and run setup script
scp scripts/setup-server.sh user@raindrop.darshanpania.me:/tmp/
ssh user@raindrop.darshanpania.me
sudo bash /tmp/setup-server.sh
```

- [ ] Script executed successfully
- [ ] Docker installed and running: `docker --version`
- [ ] Docker Compose installed: `docker-compose --version`
- [ ] Firewall configured: `sudo ufw status`
- [ ] Deployment directory created: `/opt/raindrop-mcp`
- [ ] Log out and back in (for Docker group changes)

## DNS Configuration

### 5. DNS Setup

- [ ] Logged into DNS provider (Cloudflare/Namecheap/Route53/etc.)
- [ ] A record created:
  - Type: `A`
  - Name: `raindrop`
  - Value: `YOUR_SERVER_IP`
  - TTL: `3600` or Auto

- [ ] DNS propagation verified:
  ```bash
  dig raindrop.darshanpania.me
  # Should return your server IP
  ```

- [ ] Online checker verified: https://dnschecker.org
- [ ] Wait time if needed (DNS propagation): `____` minutes

## SSL Certificate

### 6. SSL Configuration

```bash
# Copy and run SSL setup script
scp scripts/setup-ssl.sh user@raindrop.darshanpania.me:/tmp/
ssh user@raindrop.darshanpania.me
sudo bash /tmp/setup-ssl.sh raindrop.darshanpania.me your-email@example.com
```

- [ ] Script executed successfully
- [ ] Certificate obtained from Let's Encrypt
- [ ] Certificates copied to nginx/ssl/
- [ ] Certificate permissions set correctly
- [ ] Auto-renewal cron job configured
- [ ] Certificate verified:
  ```bash
  sudo certbot certificates
  ```

## Application Deployment

### 7. Environment Configuration

```bash
# On local machine
cp .env.example .env
vim .env  # Edit with your values
```

Edit `.env` file:

- [ ] `RAINDROP_API_TOKEN` set
- [ ] `SERVER_HOST` = `raindrop.darshanpania.me`
- [ ] `SERVER_USER` set (your SSH username)
- [ ] `SERVER_PORT` = `22` (or your SSH port)
- [ ] `DEPLOY_PATH` = `/opt/raindrop-mcp`
- [ ] `DEFAULT_COLLECTION` set (default: `-1`)
- [ ] `MAX_RESULTS` set (default: `50`)
- [ ] `LOG_LEVEL` set (default: `info`)
- [ ] `SSL_EMAIL` set
- [ ] `DOMAIN` = `raindrop.darshanpania.me`

### 8. First Deployment

```bash
# Deploy to production
./scripts/deploy.sh production
```

- [ ] Local build completed
- [ ] Deployment package created
- [ ] Package uploaded to server
- [ ] Dependencies installed on server
- [ ] Docker containers built
- [ ] Containers started successfully
- [ ] Health check passed

### 9. Deployment Verification

```bash
# Test all endpoints
./scripts/test-deployment.sh https://raindrop.darshanpania.me
```

- [ ] Health endpoint working: `https://raindrop.darshanpania.me/health`
- [ ] Ready endpoint working: `https://raindrop.darshanpania.me/ready`
- [ ] Live endpoint working: `https://raindrop.darshanpania.me/live`
- [ ] Metrics endpoint accessible: `https://raindrop.darshanpania.me/metrics`
- [ ] SSL certificate valid (check browser)
- [ ] No certificate warnings

### 10. Container Status

```bash
# Check running containers
ssh user@raindrop.darshanpania.me 'cd /opt/raindrop-mcp/current && docker-compose ps'
```

- [ ] `raindrop-mcp` container: `Up`
- [ ] `nginx` container: `Up`
- [ ] Both containers healthy

## GitHub Integration

### 11. GitHub Secrets Configuration

Go to: `https://github.com/darshanpania/raindrop-mcp-remote/settings/secrets/actions`

Add secrets:

- [ ] `SSH_PRIVATE_KEY` - Your SSH private key
- [ ] `SERVER_HOST` - `raindrop.darshanpania.me`
- [ ] `SERVER_USER` - Your SSH username
- [ ] `DEPLOY_PATH` - `/opt/raindrop-mcp`
- [ ] `RAINDROP_API_TOKEN` - Your Raindrop API token
- [ ] `DEFAULT_COLLECTION` - (Optional) Default collection ID
- [ ] `MAX_RESULTS` - (Optional) Max results per query

### 12. CI/CD Verification

- [ ] Push to main branch
- [ ] GitHub Actions workflow triggered
- [ ] All CI checks passed
- [ ] Docker image built and pushed
- [ ] Automatic deployment succeeded
- [ ] Post-deployment tests passed

## Post-Deployment

### 13. Monitoring Setup

- [ ] Bookmark health check URL for monitoring
- [ ] Set up uptime monitoring (UptimeRobot/Pingdom/etc.)
- [ ] Configure SSL expiration alerts
- [ ] Test log access:
  ```bash
  ./scripts/logs.sh
  ```

### 14. Documentation

- [ ] Team notified of new deployment
- [ ] Production URL shared: `https://raindrop.darshanpania.me`
- [ ] Documentation links shared:
  - [Deployment Guide](docs/DEPLOYMENT.md)
  - [DNS & HTTPS Setup](docs/DNS-HTTPS-SETUP.md)
  - [Production README](docs/PRODUCTION-README.md)

### 15. Security Review

- [ ] API tokens stored securely (not in git)
- [ ] SSH keys protected (not shared)
- [ ] Firewall rules reviewed
- [ ] SSL certificate auto-renewal working
- [ ] Security headers verified:
  ```bash
  curl -I https://raindrop.darshanpania.me
  ```
- [ ] No sensitive data in logs

### 16. Backup Verification

- [ ] Deployment backup created: `/opt/raindrop-mcp/backup_*`
- [ ] Rollback script tested (in dev/staging):
  ```bash
  ./scripts/rollback.sh
  ```
- [ ] Certificate renewal script accessible: `/opt/raindrop-mcp/renew-cert.sh`

## Operational Readiness

### 17. Final Checks

- [ ] Service responding correctly
- [ ] Health checks passing consistently
- [ ] Logs showing normal operation
- [ ] No errors in container logs:
  ```bash
  ssh user@raindrop.darshanpania.me \
    'cd /opt/raindrop-mcp/current && docker-compose logs --tail=100'
  ```

### 18. Load Testing (Optional)

- [ ] Basic load test performed
- [ ] Response times acceptable
- [ ] No memory leaks observed
- [ ] Container resources adequate

### 19. Documentation Complete

- [ ] Deployment recorded in change log
- [ ] Runbook updated with production details
- [ ] On-call procedures documented
- [ ] Emergency contacts updated

## Maintenance Schedule

### 20. Ongoing Tasks

- [ ] Daily: Monitor health endpoints
- [ ] Weekly: Review logs for errors
- [ ] Weekly: Check SSL certificate expiration
- [ ] Monthly: Update dependencies: `npm update`
- [ ] Monthly: Review security advisories
- [ ] Quarterly: Review and update documentation

## Rollback Plan

### If Something Goes Wrong

```bash
# Quick rollback
./scripts/rollback.sh

# Or manual rollback
ssh user@raindrop.darshanpania.me
cd /opt/raindrop-mcp
mv current current_failed
mv backup_YYYYMMDD_HHMMSS current
cd current
docker-compose up -d
```

- [ ] Rollback procedure tested
- [ ] Team aware of rollback process

## Support Contacts

- **Primary Contact**: Darshan Pania
- **Email**: admin@darshanpania.me
- **Repository**: https://github.com/darshanpania/raindrop-mcp-remote
- **Issues**: https://github.com/darshanpania/raindrop-mcp-remote/issues

## Sign-off

- [ ] All checklist items completed
- [ ] Deployment successful
- [ ] Production system stable
- [ ] Documentation updated
- [ ] Team notified

**Deployed by**: ___________________________  
**Date**: ___________________________  
**Time**: ___________________________  
**Deployment Version**: ___________________________

---

## Quick Reference Commands

```bash
# Check service status
curl https://raindrop.darshanpania.me/health | jq

# View logs
./scripts/logs.sh

# Deploy update
./scripts/deploy.sh production

# Rollback
./scripts/rollback.sh

# SSH to server
ssh user@raindrop.darshanpania.me

# Check containers
ssh user@raindrop.darshanpania.me 'cd /opt/raindrop-mcp/current && docker-compose ps'

# Restart service
ssh user@raindrop.darshanpania.me 'cd /opt/raindrop-mcp/current && docker-compose restart'

# View container logs
ssh user@raindrop.darshanpania.me 'cd /opt/raindrop-mcp/current && docker-compose logs -f'
```

---

**Note**: Keep this checklist for future deployments and updates!