# DNS and HTTPS Configuration Guide

Complete guide for setting up DNS and HTTPS for raindrop.darshanpania.me

## DNS Configuration

### Overview

You need to configure DNS records to point your domain to your server's IP address.

### Step 1: Get Your Server IP

```bash
# SSH to your server
ssh your-user@your-server

# Get public IP
curl ifconfig.me
# or
ip addr show
```

Note your public IP address (e.g., 203.0.113.42)

### Step 2: Configure DNS Records

Log in to your DNS provider (e.g., Cloudflare, Namecheap, GoDaddy, Route53)

#### Required Record

**A Record for subdomain:**

```
Type:  A
Name:  raindrop
Value: YOUR_SERVER_IP
TTL:   Auto (or 3600)
```

#### Optional Records

**WWW subdomain (if needed):**

```
Type:  CNAME
Name:  www.raindrop
Value: raindrop.darshanpania.me
TTL:   Auto (or 3600)
```

### Step 3: Verify DNS Propagation

#### Using Command Line Tools

```bash
# Using dig
dig raindrop.darshanpania.me

# Using nslookup
nslookup raindrop.darshanpania.me

# Using host
host raindrop.darshanpania.me
```

Expected output:
```
raindrop.darshanpania.me has address YOUR_SERVER_IP
```

#### Using Online Tools

- https://dnschecker.org
- https://www.whatsmydns.net
- https://mxtoolbox.com/DNSLookup.aspx

**Note:** DNS propagation can take 5 minutes to 48 hours, but typically completes within 1 hour.

### Common DNS Providers

#### Cloudflare

1. Log in to Cloudflare Dashboard
2. Select your domain
3. Go to DNS settings
4. Add A record:
   - Type: A
   - Name: raindrop
   - IPv4 address: YOUR_SERVER_IP
   - Proxy status: DNS only (grey cloud)
   - TTL: Auto
5. Click Save

**Important:** Use "DNS only" mode initially. After SSL is set up, you can enable Cloudflare proxy (orange cloud).

#### Namecheap

1. Log in to Namecheap
2. Go to Domain List
3. Click Manage next to your domain
4. Go to Advanced DNS
5. Add New Record:
   - Type: A Record
   - Host: raindrop
   - Value: YOUR_SERVER_IP
   - TTL: Automatic
6. Click the checkmark to save

#### AWS Route 53

1. Open Route 53 Console
2. Select your hosted zone
3. Click Create Record
4. Configure:
   - Record name: raindrop
   - Record type: A
   - Value: YOUR_SERVER_IP
   - TTL: 300
   - Routing policy: Simple routing
5. Click Create records

#### Google Domains

1. Sign in to Google Domains
2. Select your domain
3. Click DNS in the left menu
4. Scroll to Custom resource records
5. Add:
   - Name: raindrop
   - Type: A
   - TTL: 1H
   - Data: YOUR_SERVER_IP
6. Click Add

## HTTPS/SSL Configuration

### Overview

We use Let's Encrypt for free SSL certificates with automatic renewal.

### Prerequisites

✅ DNS configured and propagated
✅ Port 80 and 443 open on server
✅ Server accessible via domain name

### Method 1: Automated Setup (Recommended)

Use the provided SSL setup script:

```bash
# Copy script to server
scp scripts/setup-ssl.sh your-user@raindrop.darshanpania.me:/tmp/

# SSH to server
ssh your-user@raindrop.darshanpania.me

# Run setup script
sudo bash /tmp/setup-ssl.sh raindrop.darshanpania.me admin@darshanpania.me
```

The script will:
- Install certbot if needed
- Verify DNS configuration
- Obtain SSL certificate from Let's Encrypt
- Copy certificates to nginx directory
- Set up automatic renewal
- Configure renewal cron job

### Method 2: Manual Setup

#### Step 1: Install Certbot

```bash
sudo apt-get update
sudo apt-get install certbot -y
```

#### Step 2: Stop Any Service on Port 80

```bash
# If nginx is running
sudo systemctl stop nginx

# Or if using docker-compose
cd /opt/raindrop-mcp/current
docker-compose stop nginx
```

#### Step 3: Obtain Certificate

```bash
sudo certbot certonly --standalone \
  -d raindrop.darshanpania.me \
  --email admin@darshanpania.me \
  --agree-tos \
  --non-interactive
```

Successful output:
```
Successfully received certificate.
Certificate is saved at: /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem
Key is saved at: /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem
```

#### Step 4: Copy Certificates to Nginx Directory

```bash
# Create ssl directory
sudo mkdir -p /opt/raindrop-mcp/current/nginx/ssl

# Copy certificates
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem \
  /opt/raindrop-mcp/current/nginx/ssl/
  
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem \
  /opt/raindrop-mcp/current/nginx/ssl/

# Set permissions
sudo chmod 644 /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem
sudo chmod 600 /opt/raindrop-mcp/current/nginx/ssl/privkey.pem
```

#### Step 5: Verify Certificate Files

```bash
ls -la /opt/raindrop-mcp/current/nginx/ssl/
```

Expected output:
```
-rw-r--r-- 1 root root fullchain.pem
-rw------- 1 root root privkey.pem
```

#### Step 6: Start Nginx

```bash
cd /opt/raindrop-mcp/current
docker-compose up -d nginx
```

### Method 3: Using Cloudflare SSL

If using Cloudflare:

#### Option A: Flexible SSL (Not Recommended)
- Free, but connection between Cloudflare and server is not encrypted
- Enable in Cloudflare Dashboard → SSL/TLS → Flexible

#### Option B: Full SSL (Recommended)

1. Generate Origin Certificate in Cloudflare:
   - Go to SSL/TLS → Origin Server
   - Click Create Certificate
   - Choose RSA, 2048-bit
   - Set validity period
   - Click Create

2. Save certificates:
   ```bash
   # Save Origin Certificate as fullchain.pem
   sudo nano /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem
   
   # Save Private Key as privkey.pem
   sudo nano /opt/raindrop-mcp/current/nginx/ssl/privkey.pem
   
   # Set permissions
   sudo chmod 644 /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem
   sudo chmod 600 /opt/raindrop-mcp/current/nginx/ssl/privkey.pem
   ```

3. Enable Full SSL in Cloudflare:
   - Go to SSL/TLS → Full (strict)
   - Enable proxy (orange cloud) for DNS record

### Verify SSL Configuration

#### Test HTTPS Connection

```bash
# Test with curl
curl -vI https://raindrop.darshanpania.me

# Check certificate details
openssl s_client -connect raindrop.darshanpania.me:443 -servername raindrop.darshanpania.me
```

#### Online SSL Testing Tools

- https://www.ssllabs.com/ssltest/
- https://www.digicert.com/help/
- https://www.sslshopper.com/ssl-checker.html

#### Verify Certificate Expiration

```bash
sudo certbot certificates
```

Output shows:
```
Certificate Name: raindrop.darshanpania.me
  Domains: raindrop.darshanpania.me
  Expiry Date: 2024-04-10 (VALID: 89 days)
```

### Automatic Certificate Renewal

#### Verify Renewal Configuration

```bash
# Test renewal (dry run)
sudo certbot renew --dry-run
```

#### Check Renewal Cron Job

```bash
crontab -l | grep certbot
```

Expected:
```
0 3 * * * /opt/raindrop-mcp/renew-cert.sh >> /var/log/certbot-renew.log 2>&1
```

#### Manual Renewal

```bash
# Stop nginx
cd /opt/raindrop-mcp/current
docker-compose stop nginx

# Renew certificate
sudo certbot renew

# Copy new certificates
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/fullchain.pem \
  /opt/raindrop-mcp/current/nginx/ssl/
sudo cp /etc/letsencrypt/live/raindrop.darshanpania.me/privkey.pem \
  /opt/raindrop-mcp/current/nginx/ssl/

# Restart nginx
docker-compose start nginx
```

## Troubleshooting

### DNS Issues

#### Problem: DNS not resolving

```bash
# Check if DNS is configured
dig raindrop.darshanpania.me

# Check all nameservers
dig raindrop.darshanpania.me @8.8.8.8
dig raindrop.darshanpania.me @1.1.1.1
```

**Solutions:**
- Wait for DNS propagation (up to 48 hours)
- Verify DNS records in your provider's dashboard
- Check if nameservers are correct
- Clear local DNS cache:
  ```bash
  # macOS
  sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder
  
  # Windows
  ipconfig /flushdns
  
  # Linux
  sudo systemd-resolve --flush-caches
  ```

#### Problem: DNS resolves to wrong IP

- Verify A record value in DNS provider
- Check for conflicting records
- Wait for DNS propagation

### SSL Certificate Issues

#### Problem: Certificate request fails

```bash
# Check if port 80 is accessible
curl -I http://raindrop.darshanpania.me

# Check firewall
sudo ufw status

# Check if port 80 is in use
sudo netstat -tlnp | grep :80
```

**Solutions:**
- Ensure port 80 is open in firewall
- Stop any service using port 80
- Verify DNS is propagated
- Check certbot logs:
  ```bash
  sudo tail -f /var/log/letsencrypt/letsencrypt.log
  ```

#### Problem: Certificate not trusted

```bash
# Check certificate chain
openssl s_client -connect raindrop.darshanpania.me:443 \
  -servername raindrop.darshanpania.me
```

**Solutions:**
- Verify fullchain.pem includes intermediate certificates
- Ensure correct certificate files in nginx/ssl/
- Restart nginx:
  ```bash
  cd /opt/raindrop-mcp/current
  docker-compose restart nginx
  ```

#### Problem: Mixed content warnings

- Ensure all resources load via HTTPS
- Check nginx configuration for proper proxy headers
- Verify `X-Forwarded-Proto` header is set

### HTTPS Not Working

#### Check nginx configuration

```bash
# Test nginx config
cd /opt/raindrop-mcp/current
docker-compose exec nginx nginx -t

# View nginx logs
docker-compose logs nginx
```

#### Verify SSL files

```bash
# Check if files exist
ls -la /opt/raindrop-mcp/current/nginx/ssl/

# Verify certificate content
openssl x509 -in /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem -text -noout
```

#### Check ports

```bash
# Verify port 443 is listening
sudo netstat -tlnp | grep :443

# Test HTTPS port
curl -vI https://raindrop.darshanpania.me
```

## Security Best Practices

### DNS Security

1. **Enable DNSSEC** (if supported by provider)
2. **Use CAA records** to restrict certificate authorities:
   ```
   Type:  CAA
   Name:  raindrop
   Value: 0 issue "letsencrypt.org"
   ```

3. **Monitor DNS changes** with alerts

### SSL/TLS Security

1. **Use strong ciphers** (already configured in nginx.conf)
2. **Enable HSTS** after testing:
   ```nginx
   add_header Strict-Transport-Security "max-age=63072000" always;
   ```

3. **Regular certificate rotation**
4. **Monitor certificate expiration**
5. **Use TLS 1.2+ only** (already configured)

### Additional Security Headers

Already configured in nginx.conf:
```nginx
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: no-referrer-when-downgrade
```

## Monitoring

### DNS Monitoring

```bash
# Check DNS resolution
watch -n 60 'dig raindrop.darshanpania.me +short'
```

### Certificate Monitoring

```bash
# Check expiration
sudo certbot certificates

# Check renewal log
tail -f /var/log/certbot-renew.log
```

### Automated Monitoring

Set up monitoring services:
- UptimeRobot (https://uptimerobot.com)
- Pingdom (https://www.pingdom.com)
- StatusCake (https://www.statuscake.com)

Monitor:
- HTTPS endpoint availability
- Certificate expiration
- DNS resolution
- Response time

## Additional Resources

- [Let's Encrypt Documentation](https://letsencrypt.org/docs/)
- [Certbot Documentation](https://certbot.eff.org/docs/)
- [Nginx SSL Configuration](https://nginx.org/en/docs/http/configuring_https_servers.html)
- [Mozilla SSL Configuration Generator](https://ssl-config.mozilla.org/)
- [DNS Record Types](https://www.cloudflare.com/learning/dns/dns-records/)