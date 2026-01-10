# Production Deployment Guide

Complete guide for deploying Raindrop MCP Server to production with domain configuration.

## Table of Contents

- [Overview](#overview)
- [Deployment Architecture](#deployment-architecture)
- [Pre-Deployment Checklist](#pre-deployment-checklist)
- [Server Setup](#server-setup)
- [DNS Configuration](#dns-configuration)
- [SSL/TLS Setup](#ssltls-setup)
- [Reverse Proxy Configuration](#reverse-proxy-configuration)
- [Docker Deployment](#docker-deployment)
- [Monitoring & Logging](#monitoring--logging)
- [Backup & Recovery](#backup--recovery)
- [Security Hardening](#security-hardening)
- [Performance Optimization](#performance-optimization)
- [Troubleshooting](#troubleshooting)

---

## Overview

This guide walks you through deploying the Raindrop MCP Server to production with:
- Custom domain: `raindrop.darshanpania.me`
- Docker containerization
- HTTPS with Let's Encrypt
- Nginx reverse proxy
- Monitoring and logging

---

## Deployment Architecture

```
Internet
    ↓
Cloudflare/DNS Provider
    ↓
raindrop.darshanpania.me (DNS)
    ↓
Server (YOUR_SERVER_IP)
    ↓
Nginx (Reverse Proxy) :80/:443
    ↓
Docker Container :3000
    ↓
Raindrop MCP Server
    ↓
Raindrop.io API
```

---

## Pre-Deployment Checklist

### Requirements

- ✅ Server with public IP (VPS/Cloud instance)
- ✅ Ubuntu 20.04+ or similar Linux distribution
- ✅ Minimum 1GB RAM, 1 CPU core
- ✅ 10GB disk space
- ✅ Root or sudo access
- ✅ Domain access (darshanpania.me)
- ✅ Raindrop.io API token

### Recommended Providers

**Cloud VPS:**
- DigitalOcean Droplet ($6/month)
- Linode Nanode ($5/month)
- AWS Lightsail ($3.50/month)
- Google Cloud Compute Engine
- Azure Virtual Machines

**DNS/CDN:**
- Cloudflare (Free, recommended)
- AWS Route 53
- Google Cloud DNS

---

## Server Setup

### 1. Initial Server Configuration

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl wget git vim ufw

# Configure firewall
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

### 2. Create Non-Root User (Optional but Recommended)

```bash
# Create user
sudo adduser raindrop

# Add to sudo group
sudo usermod -aG sudo raindrop

# Switch to new user
su - raindrop
```

### 3. Install Docker

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

### 4. Install Nginx

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx
```

---

## DNS Configuration

### Quick Setup

1. **Get Your Server IP:**
```bash
curl -4 ifconfig.co
```

2. **Configure DNS:**
See [DNS.md](DNS.md) for detailed provider-specific instructions.

**Quick Cloudflare Setup:**
- Type: A
- Name: raindrop
- Content: YOUR_SERVER_IP
- Proxy: Enabled (orange cloud)
- TTL: Auto

3. **Verify DNS:**
```bash
dig raindrop.darshanpania.me A +short
```

Wait 5-30 minutes for propagation if needed.

---

## SSL/TLS Setup

### Install Certbot

```bash
# Install Certbot and Nginx plugin
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d raindrop.darshanpania.me

# Follow prompts:
# - Enter email address
# - Agree to terms
# - Choose redirect option (2 recommended)
```

### Auto-Renewal

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot auto-renewal is configured by default
# Check timer
sudo systemctl status certbot.timer
```

### Manual Certificate (Alternative)

```bash
# Standalone mode (stop Nginx first)
sudo systemctl stop nginx
sudo certbot certonly --standalone -d raindrop.darshanpania.me
sudo systemctl start nginx
```

---

## Reverse Proxy Configuration

### Nginx Configuration

Create Nginx configuration for the subdomain:

```bash
sudo nano /etc/nginx/sites-available/raindrop.darshanpania.me
```

Add configuration:

```nginx
# Upstream Docker container
upstream raindrop_mcp {
    server localhost:3000;
    keepalive 64;
}

# HTTP - Redirect to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name raindrop.darshanpania.me;
    
    # Redirect all HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

# HTTPS
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name raindrop.darshanpania.me;

    # SSL certificates (managed by Certbot)
    ssl_certificate /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/raindrop.darshanpania.me.access.log;
    error_log /var/log/nginx/raindrop.darshanpania.me.error.log;

    # Proxy settings
    location / {
        proxy_pass http://raindrop_mcp;
        proxy_http_version 1.1;
        
        # Headers
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # Cache bypass
        proxy_cache_bypass $http_upgrade;
    }

    # Health check endpoint
    location /health {
        access_log off;
        proxy_pass http://raindrop_mcp/health;
    }

    # Block hidden files
    location ~ /\. {
        deny all;
    }
}
```

Enable the site:

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/raindrop.darshanpania.me /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## Docker Deployment

### 1. Clone Repository

```bash
# Clone to /opt directory
cd /opt
sudo git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote

# Set ownership
sudo chown -R $USER:$USER /opt/raindrop-mcp-remote
```

### 2. Configure Environment

```bash
# Create .env file
cp .env.example .env

# Edit with your credentials
nano .env
```

Add your configuration:
```env
RAINDROP_API_TOKEN=your_actual_token_here
NODE_ENV=production
LOG_LEVEL=info
DEFAULT_COLLECTION=-1
MAX_RESULTS=50
PORT=3000
```

### 3. Build and Start

```bash
# Build Docker image
docker-compose build

# Start in detached mode
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 4. Verify Deployment

```bash
# Test locally
curl http://localhost:3000

# Test through Nginx
curl https://raindrop.darshanpania.me

# Check Docker container
docker-compose ps
docker-compose logs raindrop-mcp
```

---

## Monitoring & Logging

### Container Monitoring

```bash
# View real-time logs
docker-compose logs -f raindrop-mcp

# Check resource usage
docker stats raindrop-mcp-server

# Inspect container
docker inspect raindrop-mcp-server
```

### Nginx Logs

```bash
# Access logs
sudo tail -f /var/log/nginx/raindrop.darshanpania.me.access.log

# Error logs
sudo tail -f /var/log/nginx/raindrop.darshanpania.me.error.log

# Log analysis
sudo cat /var/log/nginx/raindrop.darshanpania.me.access.log | grep -v "200 OK"
```

### Application Logs

```bash
# Application logs (if mounted)
tail -f /opt/raindrop-mcp-remote/logs/app.log

# Docker container logs
docker logs -f raindrop-mcp-server
```

### Log Rotation

Configure logrotate for Nginx:

```bash
sudo nano /etc/logrotate.d/raindrop-nginx
```

Add:
```
/var/log/nginx/raindrop.darshanpania.me.*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data adm
    sharedscripts
    postrotate
        [ -f /var/run/nginx.pid ] && kill -USR1 $(cat /var/run/nginx.pid)
    endscript
}
```

---

## Backup & Recovery

### Automated Backup Script

Create backup script:

```bash
sudo nano /usr/local/bin/backup-raindrop.sh
```

Add:
```bash
#!/bin/bash

BACKUP_DIR="/var/backups/raindrop"
DATE=$(date +%Y%m%d_%H%M%S)
APP_DIR="/opt/raindrop-mcp-remote"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup application files
tar -czf $BACKUP_DIR/app_$DATE.tar.gz -C $APP_DIR .

# Backup environment files
cp $APP_DIR/.env $BACKUP_DIR/.env_$DATE

# Backup Docker volumes (if any)
docker run --rm -v raindrop-data:/data -v $BACKUP_DIR:/backup \
    alpine tar -czf /backup/volumes_$DATE.tar.gz -C /data .

# Keep only last 7 days
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
find $BACKUP_DIR -name ".env_*" -mtime +7 -delete

echo "Backup completed: $DATE"
```

Make executable and schedule:
```bash
sudo chmod +x /usr/local/bin/backup-raindrop.sh

# Add to crontab (daily at 2 AM)
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-raindrop.sh >> /var/log/raindrop-backup.log 2>&1
```

### Recovery Procedure

```bash
# Stop container
docker-compose down

# Restore application files
cd /opt
sudo rm -rf raindrop-mcp-remote
sudo tar -xzf /var/backups/raindrop/app_YYYYMMDD_HHMMSS.tar.gz -C /opt/raindrop-mcp-remote

# Restore environment
cp /var/backups/raindrop/.env_YYYYMMDD_HHMMSS /opt/raindrop-mcp-remote/.env

# Rebuild and start
cd /opt/raindrop-mcp-remote
docker-compose build
docker-compose up -d
```

---

## Security Hardening

### 1. SSH Security

```bash
# Edit SSH config
sudo nano /etc/ssh/sshd_config
```

Configure:
```
# Disable root login
PermitRootLogin no

# Use key-based authentication only
PasswordAuthentication no
PubkeyAuthentication yes

# Change default port (optional)
Port 2222

# Limit users
AllowUsers raindrop
```

Restart SSH:
```bash
sudo systemctl restart sshd
```

### 2. Firewall Rules

```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # or your custom SSH port
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Check status
sudo ufw status verbose
```

### 3. Fail2Ban

```bash
# Install Fail2Ban
sudo apt install -y fail2ban

# Configure
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local
```

Enable protections:
```ini
[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/error.log
maxretry = 3
```

Start Fail2Ban:
```bash
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
sudo fail2ban-client status
```

### 4. Automatic Security Updates

```bash
# Install unattended-upgrades
sudo apt install -y unattended-upgrades

# Configure
sudo dpkg-reconfigure -plow unattended-upgrades
```

---

## Performance Optimization

### 1. Nginx Optimization

Edit `/etc/nginx/nginx.conf`:

```nginx
# Worker processes
worker_processes auto;
worker_rlimit_nofile 65535;

events {
    worker_connections 4096;
    use epoll;
    multi_accept on;
}

http {
    # Compression
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss;

    # Connection pooling
    keepalive_timeout 65;
    keepalive_requests 100;

    # Buffers
    client_body_buffer_size 128k;
    client_max_body_size 10m;
    client_header_buffer_size 1k;
    large_client_header_buffers 4 4k;
    output_buffers 1 32k;
    postpone_output 1460;

    # Timeouts
    client_header_timeout 3m;
    client_body_timeout 3m;
    send_timeout 3m;
}
```

### 2. Docker Resource Limits

Update `docker-compose.yml`:

```yaml
deploy:
  resources:
    limits:
      cpus: '1.0'
      memory: 1G
    reservations:
      cpus: '0.5'
      memory: 512M
```

### 3. Enable HTTP/2

Already configured in the Nginx setup above with `http2` directive.

---

## Troubleshooting

### Common Issues

**1. Container Won't Start**
```bash
# Check logs
docker-compose logs raindrop-mcp

# Verify environment
docker-compose config

# Rebuild
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

**2. SSL Certificate Issues**
```bash
# Check certificate
sudo certbot certificates

# Renew manually
sudo certbot renew

# Test Nginx config
sudo nginx -t
```

**3. 502 Bad Gateway**
```bash
# Check if container is running
docker-compose ps

# Check container logs
docker-compose logs raindrop-mcp

# Verify port binding
sudo netstat -tlnp | grep 3000

# Restart services
docker-compose restart
sudo systemctl restart nginx
```

**4. DNS Not Resolving**
```bash
# Check DNS
dig raindrop.darshanpania.me A +short

# Clear cache
sudo systemd-resolve --flush-caches

# Check from different location
dig @8.8.8.8 raindrop.darshanpania.me A
```

### Health Checks

Create a monitoring script:

```bash
#!/bin/bash

# Check if container is running
if ! docker-compose ps | grep -q "Up"; then
    echo "Container is down!"
    docker-compose up -d
fi

# Check HTTPS response
if ! curl -sf https://raindrop.darshanpania.me > /dev/null; then
    echo "HTTPS not responding!"
    # Send alert or restart
fi
```

---

## Maintenance

### Regular Tasks

**Daily:**
- Monitor logs for errors
- Check container status
- Verify backups completed

**Weekly:**
- Review resource usage
- Check for security updates
- Analyze access logs

**Monthly:**
- Update Docker images
- Review SSL certificates
- Test recovery procedures
- Rotate logs

### Update Procedure

```bash
# Pull latest code
cd /opt/raindrop-mcp-remote
git pull origin main

# Rebuild and restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# Verify
docker-compose logs -f
curl https://raindrop.darshanpania.me
```

---

## Support

- 📖 [Docker Documentation](DOCKER.md)
- 🌐 [DNS Setup Guide](DNS.md)
- 📘 [Main README](README.md)
- 🐛 [GitHub Issues](https://github.com/darshanpania/raindrop-mcp-remote/issues)

---

**Deployment Checklist:**

- [ ] Server provisioned and configured
- [ ] Docker and Docker Compose installed
- [ ] Nginx installed and configured
- [ ] DNS records created and propagated
- [ ] SSL certificate obtained and installed
- [ ] Application deployed and running
- [ ] Firewall configured
- [ ] Monitoring enabled
- [ ] Backups configured
- [ ] Security hardening completed
- [ ] Documentation updated
- [ ] Team notified

**🎉 Your Raindrop MCP Server is now live at https://raindrop.darshanpania.me**
