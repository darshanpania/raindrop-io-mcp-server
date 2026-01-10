# Production Deployment Guide

This guide covers the complete deployment process for the Raindrop MCP Server to production at `raindrop.darshanpania.me`.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Server Setup](#server-setup)
- [DNS Configuration](#dns-configuration)
- [SSL Certificate Setup](#ssl-certificate-setup)
- [Deployment](#deployment)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### Local Requirements

- Node.js 18 or higher
- Docker and Docker Compose
- SSH access to the production server
- Git

### Server Requirements

- Ubuntu 20.04 LTS or later (recommended)
- 1GB RAM minimum (2GB recommended)
- 10GB disk space minimum
- Root or sudo access
- Public IP address

### Required Credentials

- Raindrop.io API token (from https://app.raindrop.io/settings/integrations)
- SSH private key for server access
- Domain access for DNS configuration

## Server Setup

### 1. Prepare Your Server

Connect to your server:

```bash
ssh your-user@raindrop.darshanpania.me
```

### 2. Run Server Setup Script

From your local machine, copy and run the setup script:

```bash
# Copy setup script to server
scp scripts/setup-server.sh your-user@raindrop.darshanpania.me:/tmp/

# SSH to server and run setup
ssh your-user@raindrop.darshanpania.me
sudo bash /tmp/setup-server.sh
```

This script will:
- Update system packages
- Install Docker and Docker Compose
- Install required utilities (curl, wget, git, certbot, etc.)
- Configure firewall (UFW)
- Create deployment directory at `/opt/raindrop-mcp`
- Set up systemd service
- Configure log rotation

### 3. Verify Installation

```bash
# Check Docker installation
docker --version
docker-compose --version

# Check firewall status
sudo ufw status

# Verify deployment directory
ls -la /opt/raindrop-mcp
```

## DNS Configuration

### 1. Configure A Record

Add an A record in your DNS provider pointing to your server's IP address:

```
Type: A
Name: raindrop (or @ for root domain)
Value: YOUR_SERVER_IP
TTL: 3600 (or automatic)
```

### 2. Verify DNS Propagation

Wait for DNS propagation (usually 5-60 minutes) and verify:

```bash
# From your local machine
dig raindrop.darshanpania.me

# Or use online tools
# https://dnschecker.org
```

The A record should point to your server's IP address.

### Optional: Configure WWW Subdomain

If you want www.raindrop.darshanpania.me to work:

```
Type: CNAME
Name: www
Value: raindrop.darshanpania.me
TTL: 3600
```

## SSL Certificate Setup

### 1. Run SSL Setup Script

After DNS is configured and propagated:

```bash
# Copy SSL setup script to server
scp scripts/setup-ssl.sh your-user@raindrop.darshanpania.me:/tmp/

# SSH to server and run setup
ssh your-user@raindrop.darshanpania.me
sudo bash /tmp/setup-ssl.sh raindrop.darshanpania.me admin@darshanpania.me
```

This script will:
- Obtain SSL certificate from Let's Encrypt
- Copy certificates to the nginx/ssl directory
- Set up automatic renewal (runs daily at 3 AM)
- Configure certificate permissions

### 2. Verify SSL Certificate

```bash
# Check certificate files
ls -la /etc/letsencrypt/live/raindrop.darshanpania.me/
ls -la /opt/raindrop-mcp/current/nginx/ssl/

# Test certificate
sudo certbot certificates
```

### Manual SSL Setup (Alternative)

If the script fails, you can manually obtain certificates:

```bash
# Install certbot
sudo apt-get install certbot

# Stop any service using port 80
sudo systemctl stop nginx

# Obtain certificate
sudo certbot certonly --standalone \
  -d raindrop.darshanpania.me \
  --email admin@darshanpania.me \
  --agree-tos

# Copy certificates
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem \
  /opt/raindrop-mcp/current/nginx/ssl/
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem \
  /opt/raindrop-mcp/current/nginx/ssl/

# Set permissions
sudo chmod 644 /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem
sudo chmod 600 /opt/raindrop-mcp/current/nginx/ssl/privkey.pem
```

## Deployment

### 1. Configure Local Environment

Create `.env` file from the example:

```bash
cp .env.example .env
```

Edit `.env` and set your values:

```bash
# Server Configuration
SERVER_HOST=raindrop.darshanpania.me
SERVER_USER=your-ssh-user
SERVER_PORT=22
DEPLOY_PATH=/opt/raindrop-mcp

# Raindrop API
RAINDROP_API_TOKEN=your-raindrop-api-token
DEFAULT_COLLECTION=-1
MAX_RESULTS=50

# Application
LOG_LEVEL=info
NODE_ENV=production
HEALTH_CHECK_PORT=3000

# SSL
SSL_EMAIL=admin@darshanpania.me
DOMAIN=raindrop.darshanpania.me
```

### 2. Test SSH Connection

```bash
ssh your-user@raindrop.darshanpania.me
```

Ensure you can connect without password (using SSH keys).

### 3. Run Deployment Script

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Deploy to production
./scripts/deploy.sh production
```

The deployment script will:
1. Build the application locally
2. Create a deployment package
3. Upload to the server
4. Backup current deployment
5. Extract new deployment
6. Install dependencies
7. Create environment configuration
8. Build and start Docker containers
9. Verify deployment

### 4. Verify Deployment

```bash
# Test deployment endpoints
./scripts/test-deployment.sh https://raindrop.darshanpania.me

# Check service status
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose ps'
```

### 5. View Logs

```bash
# View all logs
./scripts/logs.sh

# View specific service logs
./scripts/logs.sh raindrop-mcp
./scripts/logs.sh nginx
```

## Automated Deployment with GitHub Actions

### 1. Configure GitHub Secrets

Go to your repository settings → Secrets and variables → Actions, and add:

**Required Secrets:**

- `SSH_PRIVATE_KEY` - Your SSH private key for server access
- `SERVER_HOST` - raindrop.darshanpania.me
- `SERVER_USER` - Your SSH username
- `DEPLOY_PATH` - /opt/raindrop-mcp
- `RAINDROP_API_TOKEN` - Your Raindrop.io API token

**Optional Secrets:**

- `DEFAULT_COLLECTION` - Default collection ID (-1 for unsorted)
- `MAX_RESULTS` - Maximum results per query (default: 50)

### 2. Trigger Deployment

Deployment automatically triggers when you push to the `main` branch:

```bash
git push origin main
```

Or manually trigger from GitHub Actions tab.

### 3. Monitor Deployment

Watch the deployment progress in GitHub Actions:
- Go to your repository → Actions
- Click on the latest workflow run
- Monitor each step

## Monitoring

### Health Check Endpoints

```bash
# Health check (includes service status)
curl https://raindrop.darshanpania.me/health | jq

# Readiness check
curl https://raindrop.darshanpania.me/ready | jq

# Liveness check
curl https://raindrop.darshanpania.me/live | jq

# Metrics
curl https://raindrop.darshanpania.me/metrics | jq
```

### Docker Status

```bash
# Check running containers
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose ps'

# View resource usage
ssh your-user@raindrop.darshanpania.me 'docker stats'
```

### Log Monitoring

```bash
# View real-time logs
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose logs -f'

# View last 100 lines
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose logs --tail=100'

# View nginx access logs
ssh your-user@raindrop.darshanpania.me \
  'tail -f /opt/raindrop-mcp/current/nginx/logs/raindrop-mcp-access.log'
```

### System Monitoring

```bash
# Check disk usage
ssh your-user@raindrop.darshanpania.me 'df -h'

# Check memory usage
ssh your-user@raindrop.darshanpania.me 'free -h'

# Check system load
ssh your-user@raindrop.darshanpania.me 'uptime'
```

## Rollback

If something goes wrong with a deployment:

```bash
# Rollback to previous version
./scripts/rollback.sh
```

This will:
1. Stop the current deployment
2. Restore the most recent backup
3. Start the previous version

## Maintenance

### Update Application

```bash
# Pull latest changes
git pull origin main

# Deploy
./scripts/deploy.sh production
```

### Renew SSL Certificate

Certificates auto-renew daily. To manually renew:

```bash
ssh your-user@raindrop.darshanpania.me
sudo /opt/raindrop-mcp/renew-cert.sh
```

### Update Dependencies

```bash
# Update npm packages
npm update
npm audit fix

# Rebuild and redeploy
npm run build
./scripts/deploy.sh production
```

### Restart Services

```bash
# Restart all services
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose restart'

# Restart specific service
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose restart raindrop-mcp'
```

## Troubleshooting

### Deployment Fails

1. **Check SSH connection:**
   ```bash
   ssh your-user@raindrop.darshanpania.me
   ```

2. **Verify environment variables:**
   ```bash
   cat .env
   ```

3. **Check server logs:**
   ```bash
   ./scripts/logs.sh
   ```

### SSL Certificate Issues

1. **Verify DNS:**
   ```bash
   dig raindrop.darshanpania.me
   ```

2. **Check certificate:**
   ```bash
   sudo certbot certificates
   ```

3. **Test certificate:**
   ```bash
   curl -vI https://raindrop.darshanpania.me
   ```

### Container Issues

1. **Check container status:**
   ```bash
   ssh your-user@raindrop.darshanpania.me \
     'cd /opt/raindrop-mcp/current && docker-compose ps'
   ```

2. **View container logs:**
   ```bash
   ssh your-user@raindrop.darshanpania.me \
     'cd /opt/raindrop-mcp/current && docker-compose logs raindrop-mcp'
   ```

3. **Restart containers:**
   ```bash
   ssh your-user@raindrop.darshanpania.me \
     'cd /opt/raindrop-mcp/current && docker-compose restart'
   ```

### Health Check Fails

1. **Check if service is running:**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Check Raindrop API:**
   ```bash
   curl -H "Authorization: Bearer YOUR_TOKEN" \
     https://api.raindrop.io/rest/v1/user
   ```

3. **Verify environment variables:**
   ```bash
   ssh your-user@raindrop.darshanpania.me \
     'cd /opt/raindrop-mcp/current && cat .env'
   ```

## Security Best Practices

1. **Keep secrets secure:**
   - Never commit `.env` or `config.json` files
   - Use GitHub Secrets for CI/CD
   - Rotate API tokens regularly

2. **Update regularly:**
   - Keep dependencies updated
   - Apply security patches
   - Monitor security advisories

3. **Monitor access:**
   - Review nginx access logs
   - Set up fail2ban for SSH
   - Use strong SSH keys

4. **Backup:**
   - Automated backups before each deployment
   - Regular database/config backups
   - Test restore procedures

## Support

For issues or questions:
- Check the troubleshooting section
- Review logs for error messages
- Open an issue on GitHub
- Contact: admin@darshanpania.me