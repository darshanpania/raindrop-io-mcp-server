# DNS Setup Guide for raindrop.darshanpania.me

Complete guide for configuring DNS records to point your subdomain to the Raindrop MCP Server.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [DNS Record Types](#dns-record-types)
- [Provider-Specific Instructions](#provider-specific-instructions)
  - [Cloudflare](#cloudflare)
  - [AWS Route 53](#aws-route-53)
  - [Namecheap](#namecheap)
  - [GoDaddy](#godaddy)
  - [Google Cloud DNS](#google-cloud-dns)
- [Configuration Examples](#configuration-examples)
- [DNS Propagation](#dns-propagation)
- [SSL/TLS Certificates](#ssltls-certificates)
- [Security Considerations](#security-considerations)
- [Troubleshooting](#troubleshooting)
- [Testing](#testing)

---

## Overview

This guide helps you configure DNS records for **raindrop.darshanpania.me** to point to your Raindrop MCP Server deployment.

**Common Scenarios:**
- Point subdomain to a server IP address (A/AAAA records)
- Point subdomain to another domain (CNAME record)
- Set up for cloud deployments (varies by provider)

---

## Prerequisites

Before starting, gather:
- ✅ Your server's public IP address (IPv4 and/or IPv6)
- ✅ Access to your DNS provider's control panel
- ✅ Domain ownership verification (if required by provider)
- ✅ SSL certificate ready (Let's Encrypt recommended)

---

## DNS Record Types

### A Record (IPv4)
Maps domain to an IPv4 address.

```
Type: A
Name: raindrop
Value: 192.0.2.1
TTL: 300 (or Auto)
```

### AAAA Record (IPv6)
Maps domain to an IPv6 address.

```
Type: AAAA
Name: raindrop
Value: 2001:0db8:85a3:0000:0000:8a2e:0370:7334
TTL: 300 (or Auto)
```

### CNAME Record
Points subdomain to another domain (cannot be used for root domain).

```
Type: CNAME
Name: raindrop
Value: your-server.example.com
TTL: 300 (or Auto)
```

### Recommended TTL Values
- **Development/Testing**: 300 seconds (5 minutes)
- **Production (stable)**: 3600 seconds (1 hour)
- **Production (high availability)**: 300-600 seconds

---

## Provider-Specific Instructions

### Cloudflare

Cloudflare is recommended for its free SSL, DDoS protection, and CDN features.

#### Setup Steps

1. **Log in to Cloudflare Dashboard**
   - Go to https://dash.cloudflare.com/
   - Select your domain: `darshanpania.me`

2. **Add DNS Record**
   - Click **DNS** in the left sidebar
   - Click **Add record** button

3. **Configure A Record**
   ```
   Type: A
   Name: raindrop
   IPv4 address: YOUR_SERVER_IP
   Proxy status: ☑️ Proxied (orange cloud) - Recommended
   TTL: Auto
   ```

4. **Configure AAAA Record (if using IPv6)**
   ```
   Type: AAAA
   Name: raindrop
   IPv6 address: YOUR_IPv6_ADDRESS
   Proxy status: ☑️ Proxied
   TTL: Auto
   ```

5. **Alternative: CNAME Record**
   ```
   Type: CNAME
   Name: raindrop
   Target: your-server.example.com
   Proxy status: ☑️ Proxied
   TTL: Auto
   ```

#### Cloudflare-Specific Features

**Enable SSL/TLS:**
1. Go to **SSL/TLS** > **Overview**
2. Set encryption mode to **Full** or **Full (strict)**
3. Enable **Always Use HTTPS**

**Configure Firewall Rules:**
```
SSL/TLS > Edge Certificates
☑️ Always Use HTTPS
☑️ Automatic HTTPS Rewrites
☑️ Opportunistic Encryption
```

**Page Rules (Optional):**
- Force HTTPS: `http://raindrop.darshanpania.me/*` → Always Use HTTPS
- Cache everything: Configure based on your needs

#### Cloudflare CLI (Optional)

```bash
# Install Cloudflare CLI
npm install -g cloudflare-cli

# Add A record
cloudflare add raindrop.darshanpania.me A YOUR_SERVER_IP

# Add AAAA record
cloudflare add raindrop.darshanpania.me AAAA YOUR_IPv6_ADDRESS
```

---

### AWS Route 53

AWS Route 53 is ideal if you're deploying on AWS infrastructure.

#### Setup Steps

1. **Open Route 53 Console**
   - Navigate to https://console.aws.amazon.com/route53/
   - Select **Hosted zones**
   - Click on `darshanpania.me`

2. **Create Record Set**
   - Click **Create record**
   - Choose **Simple routing**

3. **Configure A Record**
   ```
   Record name: raindrop
   Record type: A - IPv4 address
   Value: YOUR_SERVER_IP
   TTL: 300
   Routing policy: Simple routing
   ```

4. **Configure AAAA Record**
   ```
   Record name: raindrop
   Record type: AAAA - IPv6 address
   Value: YOUR_IPv6_ADDRESS
   TTL: 300
   ```

5. **Alternative: Alias Record (for AWS resources)**
   ```
   Record name: raindrop
   Record type: A - IPv4 address
   Alias: Yes
   Alias target: [Select your ELB/CloudFront/etc.]
   Routing policy: Simple routing
   ```

#### Route 53 Health Checks

Set up health checks for high availability:

```json
{
  "Type": "HTTP",
  "ResourcePath": "/health",
  "FullyQualifiedDomainName": "raindrop.darshanpania.me",
  "Port": 443,
  "RequestInterval": 30,
  "FailureThreshold": 3
}
```

#### AWS CLI Commands

```bash
# Install AWS CLI
pip install awscli

# Configure credentials
aws configure

# Create A record
aws route53 change-resource-record-sets \
  --hosted-zone-id YOUR_ZONE_ID \
  --change-batch '{
    "Changes": [{
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "raindrop.darshanpania.me",
        "Type": "A",
        "TTL": 300,
        "ResourceRecords": [{"Value": "YOUR_SERVER_IP"}]
      }
    }]
  }'
```

---

### Namecheap

Popular registrar with straightforward DNS management.

#### Setup Steps

1. **Log in to Namecheap**
   - Go to https://www.namecheap.com/
   - Navigate to **Domain List**
   - Click **Manage** next to `darshanpania.me`

2. **Access Advanced DNS**
   - Click **Advanced DNS** tab

3. **Add A Record**
   ```
   Type: A Record
   Host: raindrop
   Value: YOUR_SERVER_IP
   TTL: Automatic (or 5 min)
   ```

4. **Add AAAA Record (Optional)**
   ```
   Type: AAAA Record
   Host: raindrop
   Value: YOUR_IPv6_ADDRESS
   TTL: Automatic
   ```

5. **Add CNAME Record (Alternative)**
   ```
   Type: CNAME Record
   Host: raindrop
   Value: your-server.example.com
   TTL: Automatic
   ```

#### Namecheap SSL Certificate

If using Namecheap's SSL:
1. Purchase SSL certificate
2. Go to **SSL Certificates** section
3. Generate CSR
4. Complete validation
5. Install certificate on your server

---

### GoDaddy

Another popular registrar with DNS management.

#### Setup Steps

1. **Log in to GoDaddy**
   - Go to https://www.godaddy.com/
   - Navigate to **My Products**
   - Find `darshanpania.me` and click **DNS**

2. **Add A Record**
   - Click **Add** button
   - Select **A** from type dropdown
   ```
   Type: A
   Name: raindrop
   Value: YOUR_SERVER_IP
   TTL: 600 seconds (or Custom)
   ```

3. **Add AAAA Record**
   ```
   Type: AAAA
   Name: raindrop
   Value: YOUR_IPv6_ADDRESS
   TTL: 600 seconds
   ```

4. **Add CNAME Record (Alternative)**
   ```
   Type: CNAME
   Name: raindrop
   Value: your-server.example.com
   TTL: 1 Hour
   ```

5. **Save Changes**
   - Click **Save** at the bottom

#### GoDaddy Domain Forwarding

Alternative to DNS records:
- Navigate to **Forwarding** section
- Add domain forwarding rule
- Set up 301 redirect if needed

---

### Google Cloud DNS

Ideal for Google Cloud Platform deployments.

#### Setup Steps

1. **Open Cloud DNS Console**
   - Go to https://console.cloud.google.com/net-services/dns
   - Select your project
   - Click on `darshanpania.me` zone

2. **Add Record Set**
   - Click **Add record set**

3. **Configure A Record**
   ```
   DNS name: raindrop
   Resource record type: A
   TTL: 5 (minutes)
   IPv4 addresses: YOUR_SERVER_IP
   ```

4. **Configure AAAA Record**
   ```
   DNS name: raindrop
   Resource record type: AAAA
   TTL: 5
   IPv6 addresses: YOUR_IPv6_ADDRESS
   ```

#### gcloud CLI Commands

```bash
# Install gcloud CLI
curl https://sdk.cloud.google.com | bash

# Create A record
gcloud dns record-sets create raindrop.darshanpania.me. \
  --rrdatas=YOUR_SERVER_IP \
  --type=A \
  --ttl=300 \
  --zone=darshanpania-me

# Create AAAA record
gcloud dns record-sets create raindrop.darshanpania.me. \
  --rrdatas=YOUR_IPv6_ADDRESS \
  --type=AAAA \
  --ttl=300 \
  --zone=darshanpania-me
```

---

## Configuration Examples

### Simple A Record Setup

**Scenario:** Point subdomain to a VPS with static IP

```
Type: A
Name: raindrop
Value: 203.0.113.10
TTL: 300
```

Test:
```bash
dig raindrop.darshanpania.me A +short
# Should return: 203.0.113.10
```

### Dual Stack (IPv4 + IPv6)

**Scenario:** Support both IPv4 and IPv6

```
# IPv4
Type: A
Name: raindrop
Value: 203.0.113.10
TTL: 300

# IPv6
Type: AAAA
Name: raindrop
Value: 2001:db8:85a3::8a2e:370:7334
TTL: 300
```

Test:
```bash
dig raindrop.darshanpania.me A +short
dig raindrop.darshanpania.me AAAA +short
```

### CNAME to Load Balancer

**Scenario:** Point to cloud load balancer

```
Type: CNAME
Name: raindrop
Value: lb-12345.us-east-1.elb.amazonaws.com
TTL: 300
```

### Multiple Records for High Availability

**Scenario:** Round-robin DNS for multiple servers

```
Type: A
Name: raindrop
Value: 203.0.113.10
TTL: 300

Type: A
Name: raindrop
Value: 203.0.113.11
TTL: 300
```

---

## DNS Propagation

DNS changes take time to propagate globally.

### Propagation Timeframe

- **Local ISP DNS**: 5-30 minutes
- **Global propagation**: 24-48 hours (typically much faster)
- **Depends on TTL**: Lower TTL = faster updates

### Check Propagation Status

#### Online Tools

1. **DNS Checker** - https://dnschecker.org/
   - Enter: `raindrop.darshanpania.me`
   - Select record type: A, AAAA, or CNAME
   - Click **Search**

2. **What's My DNS** - https://www.whatsmydns.net/
   - Enter domain and select record type
   - View propagation worldwide

3. **DNS Propagation Checker** - https://www.dnswatch.info/
   - Real-time DNS propagation monitoring

#### Command Line Tools

**Using dig:**
```bash
# Check A record
dig raindrop.darshanpania.me A

# Check AAAA record
dig raindrop.darshanpania.me AAAA

# Check from specific DNS server
dig @8.8.8.8 raindrop.darshanpania.me A

# Check from Cloudflare DNS
dig @1.1.1.1 raindrop.darshanpania.me A

# Short answer only
dig raindrop.darshanpania.me A +short
```

**Using nslookup:**
```bash
# Basic lookup
nslookup raindrop.darshanpania.me

# Query specific DNS server
nslookup raindrop.darshanpania.me 8.8.8.8

# Query AAAA record
nslookup -type=AAAA raindrop.darshanpania.me
```

**Using host:**
```bash
# Simple lookup
host raindrop.darshanpania.me

# Verbose output
host -v raindrop.darshanpania.me

# Specific record type
host -t A raindrop.darshanpania.me
```

### Force DNS Cache Clear

**Linux:**
```bash
sudo systemd-resolve --flush-caches
# or
sudo /etc/init.d/nscd restart
```

**macOS:**
```bash
sudo dscacheutil -flushcache
sudo killall -HUP mDNSResponder
```

**Windows:**
```cmd
ipconfig /flushdns
```

**Browser Cache:**
- Chrome: `chrome://net-internals/#dns` → Clear host cache
- Firefox: Restart browser or disable DNS cache in about:config

---

## SSL/TLS Certificates

Secure your subdomain with HTTPS.

### Let's Encrypt (Free, Recommended)

#### Using Certbot

```bash
# Install certbot
sudo apt-get update
sudo apt-get install certbot python3-certbot-nginx

# Generate certificate for Nginx
sudo certbot --nginx -d raindrop.darshanpania.me

# Generate certificate for Apache
sudo certbot --apache -d raindrop.darshanpania.me

# Standalone (no web server)
sudo certbot certonly --standalone -d raindrop.darshanpania.me

# DNS challenge (for servers behind firewall)
sudo certbot certonly --manual --preferred-challenges dns \
  -d raindrop.darshanpania.me
```

#### Using Docker & Certbot

```bash
docker run -it --rm --name certbot \
  -v "/etc/letsencrypt:/etc/letsencrypt" \
  -v "/var/lib/letsencrypt:/var/lib/letsencrypt" \
  certbot/certbot certonly --standalone \
  -d raindrop.darshanpania.me \
  --email your-email@example.com \
  --agree-tos
```

#### Auto-Renewal

```bash
# Test renewal
sudo certbot renew --dry-run

# Add to crontab for auto-renewal
sudo crontab -e

# Add this line:
0 3 * * * certbot renew --quiet --post-hook "systemctl reload nginx"
```

### Wildcard Certificate

For *.darshanpania.me (covers all subdomains):

```bash
# DNS challenge required for wildcard
sudo certbot certonly --manual --preferred-challenges dns \
  -d *.darshanpania.me -d darshanpania.me

# Follow instructions to add TXT record
# Certbot will provide: _acme-challenge.darshanpania.me TXT "value"
```

**DNS TXT Record for Validation:**
```
Type: TXT
Name: _acme-challenge.darshanpania.me
Value: [provided by certbot]
TTL: 300
```

### Cloudflare SSL

If using Cloudflare:

1. **SSL/TLS Settings**
   - Full (strict) mode recommended
   - Origin certificates available

2. **Generate Origin Certificate**
   - SSL/TLS → Origin Server
   - Create Certificate
   - Install on your server

3. **Configure Nginx**
```nginx
server {
    listen 443 ssl;
    server_name raindrop.darshanpania.me;
    
    ssl_certificate /path/to/cloudflare-cert.pem;
    ssl_certificate_key /path/to/cloudflare-key.pem;
    
    # Additional SSL settings...
}
```

---

## Security Considerations

### DNS Security Best Practices

1. **Enable DNSSEC**
   - Protects against DNS spoofing
   - Most modern providers support it
   - Enable in your DNS provider settings

2. **Use Strong Nameservers**
   - Prefer reputable providers (Cloudflare, AWS, Google)
   - Use multiple nameservers for redundancy

3. **Implement CAA Records**
   - Specify which CAs can issue certificates
   
   ```
   Type: CAA
   Name: @
   Value: 0 issue "letsencrypt.org"
   TTL: 300
   ```

4. **Restrict Zone Transfers**
   - Limit AXFR queries to authorized servers
   - Prevent information disclosure

5. **Monitor DNS Changes**
   - Set up alerts for unauthorized changes
   - Use DNS monitoring services

### Firewall Rules

**Allow only necessary ports:**
```bash
# UFW example
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 22/tcp    # SSH (restrict to your IP)
```

**iptables example:**
```bash
# Allow HTTP/HTTPS
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT

# Drop everything else
sudo iptables -P INPUT DROP
```

### DDoS Protection

**Cloudflare:**
- Enable "Under Attack Mode" when needed
- Configure rate limiting rules
- Use Cloudflare's DDoS protection

**AWS Shield:**
- Shield Standard (automatic)
- Shield Advanced (paid, for large attacks)

### Access Control

**Restrict by IP (if applicable):**
```nginx
# Nginx example
location / {
    allow 203.0.113.0/24;
    deny all;
}
```

---

## Troubleshooting

### Common Issues

#### 1. DNS Not Resolving

**Symptoms:** `raindrop.darshanpania.me` doesn't resolve

**Solutions:**
```bash
# Check if record exists
dig raindrop.darshanpania.me A

# Check nameservers
dig darshanpania.me NS

# Query authoritative nameserver directly
dig @ns1.cloudflare.com raindrop.darshanpania.me A

# Flush local DNS cache
sudo systemd-resolve --flush-caches
```

**Common causes:**
- DNS not yet propagated (wait 5-30 minutes)
- Incorrect record configuration
- Wrong nameservers

#### 2. SSL Certificate Issues

**Symptoms:** Certificate errors in browser

**Solutions:**
```bash
# Check certificate
openssl s_client -connect raindrop.darshanpania.me:443 -servername raindrop.darshanpania.me

# Verify certificate chain
curl -vI https://raindrop.darshanpania.me

# Test SSL configuration
testssl.sh https://raindrop.darshanpania.me
```

**Common causes:**
- Certificate not installed correctly
- Certificate expired
- Certificate doesn't match domain
- Missing intermediate certificates

#### 3. Incorrect IP Resolution

**Symptoms:** Domain resolves to wrong IP

**Solutions:**
```bash
# Check what IP it resolves to
dig raindrop.darshanpania.me A +short

# Compare with expected IP
curl -4 ifconfig.co  # Your server's public IP

# Check all nameservers
dig +trace raindrop.darshanpania.me
```

**Common causes:**
- Cached DNS records (old IP)
- Typo in DNS record
- Propagation delay

#### 4. Slow DNS Resolution

**Symptoms:** Domain takes long to resolve

**Solutions:**
```bash
# Measure DNS query time
time dig raindrop.darshanpania.me A

# Test different DNS servers
dig @8.8.8.8 raindrop.darshanpania.me A      # Google
dig @1.1.1.1 raindrop.darshanpania.me A      # Cloudflare
dig @208.67.222.222 raindrop.darshanpania.me A  # OpenDNS
```

**Common causes:**
- High TTL values
- Slow DNS provider
- Network latency

#### 5. Mixed Content Warnings

**Symptoms:** HTTPS site loads but with warnings

**Solutions:**
- Ensure all resources load via HTTPS
- Check for hardcoded HTTP links
- Enable `Content-Security-Policy` header
- Use `Strict-Transport-Security` header

```nginx
# Nginx configuration
add_header Content-Security-Policy "upgrade-insecure-requests";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

---

## Testing

### Complete DNS Test Checklist

```bash
# 1. Check A record
dig raindrop.darshanpania.me A +short
# Expected: YOUR_SERVER_IP

# 2. Check AAAA record (if configured)
dig raindrop.darshanpania.me AAAA +short
# Expected: YOUR_IPv6_ADDRESS

# 3. Check from multiple DNS servers
dig @8.8.8.8 raindrop.darshanpania.me A +short
dig @1.1.1.1 raindrop.darshanpania.me A +short

# 4. Test HTTP connection
curl -I http://raindrop.darshanpania.me

# 5. Test HTTPS connection
curl -I https://raindrop.darshanpania.me

# 6. Verify SSL certificate
openssl s_client -connect raindrop.darshanpania.me:443 -servername raindrop.darshanpania.me < /dev/null | openssl x509 -noout -dates

# 7. Check DNS propagation globally
for server in 8.8.8.8 1.1.1.1 208.67.222.222; do
  echo "Testing $server:"
  dig @$server raindrop.darshanpania.me A +short
done

# 8. Test MCP server endpoint (if applicable)
curl https://raindrop.darshanpania.me/health
```

### Automated Testing Script

Save as `test-dns.sh`:

```bash
#!/bin/bash

DOMAIN="raindrop.darshanpania.me"
EXPECTED_IP="YOUR_SERVER_IP"

echo "🧪 Testing DNS configuration for $DOMAIN"
echo "================================================"

# Test A record
echo "1️⃣  Testing A record..."
RESOLVED_IP=$(dig $DOMAIN A +short | head -n1)
if [ "$RESOLVED_IP" = "$EXPECTED_IP" ]; then
    echo "✅ A record correct: $RESOLVED_IP"
else
    echo "❌ A record incorrect. Expected: $EXPECTED_IP, Got: $RESOLVED_IP"
fi

# Test HTTPS
echo "2️⃣  Testing HTTPS..."
if curl -s -o /dev/null -w "%{http_code}" https://$DOMAIN | grep -q "200\|301\|302"; then
    echo "✅ HTTPS working"
else
    echo "❌ HTTPS not responding correctly"
fi

# Test SSL certificate
echo "3️⃣  Testing SSL certificate..."
if openssl s_client -connect $DOMAIN:443 -servername $DOMAIN < /dev/null 2>/dev/null | grep -q "Verify return code: 0"; then
    echo "✅ SSL certificate valid"
else
    echo "⚠️  SSL certificate issue detected"
fi

# Check DNS propagation
echo "4️⃣  Checking DNS propagation..."
for server in "8.8.8.8 (Google)" "1.1.1.1 (Cloudflare)" "208.67.222.222 (OpenDNS)"; do
    IP=$(echo $server | cut -d' ' -f1)
    NAME=$(echo $server | cut -d' ' -f2-)
    RESULT=$(dig @$IP $DOMAIN A +short | head -n1)
    echo "   $NAME: $RESULT"
done

echo "================================================"
echo "✨ DNS testing complete!"
```

Run with:
```bash
chmod +x test-dns.sh
./test-dns.sh
```

---

## Additional Resources

### Documentation
- [DNS RFC 1035](https://tools.ietf.org/html/rfc1035) - DNS specification
- [DNSSEC Guide](https://www.icann.org/resources/pages/dnssec-qaa-2014-01-29-en) - ICANN DNSSEC guide
- [Let's Encrypt Docs](https://letsencrypt.org/docs/) - SSL certificate documentation

### Tools
- [DNS Checker](https://dnschecker.org/) - Check DNS propagation
- [SSL Labs](https://www.ssllabs.com/ssltest/) - Test SSL configuration
- [DNS Spy](https://dnsspy.io/) - DNS lookup tool
- [MX Toolbox](https://mxtoolbox.com/) - DNS, email, and network tools

### Best Practices
- Keep TTL values reasonable (300-3600 seconds)
- Enable DNSSEC when possible
- Use CDN/proxy for DDoS protection
- Monitor DNS changes with alerts
- Regular SSL certificate renewal checks
- Maintain DNS record documentation

---

## Summary

### Quick Setup Checklist

- [ ] Choose your DNS provider
- [ ] Gather server IP address(es)
- [ ] Create A record for raindrop.darshanpania.me
- [ ] (Optional) Create AAAA record for IPv6
- [ ] Set appropriate TTL (300-600 seconds)
- [ ] Wait for DNS propagation (5-30 minutes)
- [ ] Test with `dig` or online tools
- [ ] Install SSL certificate (Let's Encrypt)
- [ ] Configure web server (Nginx/Apache)
- [ ] Test HTTPS connection
- [ ] Enable security features (DNSSEC, CAA, etc.)
- [ ] Set up monitoring and alerts

**Need Help?** Open an issue on GitHub or check the main [README.md](README.md) for support options.

---

**Last Updated:** 2026-01-10  
**Maintainer:** Darshan Pania  
**Repository:** [raindrop-mcp-remote](https://github.com/darshanpania/raindrop-mcp-remote)
