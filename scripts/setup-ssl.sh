#!/bin/bash

# SSL Setup Script using Let's Encrypt
# Run this on the server after DNS is configured

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

DOMAIN="${1:-raindrop.darshanpania.me}"
EMAIL="${2:-admin@darshanpania.me}"

echo -e "${GREEN}Setting up SSL certificates for $DOMAIN${NC}"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}Please run as root (use sudo)${NC}"
    exit 1
fi

# Check if certbot is installed
if ! command -v certbot &> /dev/null; then
    echo -e "${YELLOW}Installing certbot...${NC}"
    apt-get update
    apt-get install -y certbot
fi

# Test DNS resolution
echo -e "${YELLOW}Testing DNS resolution for $DOMAIN...${NC}"
if ! host "$DOMAIN" > /dev/null 2>&1; then
    echo -e "${RED}Error: DNS not configured for $DOMAIN${NC}"
    echo "Please configure your DNS before running this script"
    exit 1
fi
echo -e "${GREEN}DNS resolution successful${NC}"

# Create directory for Let's Encrypt validation
mkdir -p /opt/raindrop-mcp/current/nginx/ssl
mkdir -p /var/www/certbot

# Get certificate using standalone mode (before nginx is running)
echo -e "\n${YELLOW}Obtaining SSL certificate...${NC}"
echo "This may take a few minutes..."

certbot certonly \
    --standalone \
    --preferred-challenges http \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email \
    --domain "$DOMAIN" \
    --non-interactive

if [ $? -eq 0 ]; then
    echo -e "${GREEN}SSL certificate obtained successfully${NC}"
    
    # Copy certificates to nginx ssl directory
    cp "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" /opt/raindrop-mcp/current/nginx/ssl/
    cp "/etc/letsencrypt/live/$DOMAIN/privkey.pem" /opt/raindrop-mcp/current/nginx/ssl/
    
    # Set proper permissions
    chmod 644 /opt/raindrop-mcp/current/nginx/ssl/fullchain.pem
    chmod 600 /opt/raindrop-mcp/current/nginx/ssl/privkey.pem
    
    echo -e "${GREEN}Certificates copied to nginx/ssl/${NC}"
else
    echo -e "${RED}Failed to obtain SSL certificate${NC}"
    exit 1
fi

# Setup automatic renewal
echo -e "\n${YELLOW}Setting up automatic certificate renewal...${NC}"

# Create renewal script
cat > /opt/raindrop-mcp/renew-cert.sh << 'EOF'
#!/bin/bash
set -e

DOMAIN="raindrop.darshanpania.me"
DEPLOY_PATH="/opt/raindrop-mcp/current"

# Stop nginx to allow certbot to bind to port 80
cd "$DEPLOY_PATH"
docker-compose stop nginx

# Renew certificate
certbot renew --standalone

# Copy renewed certificates
cp "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" "$DEPLOY_PATH/nginx/ssl/"
cp "/etc/letsencrypt/live/$DOMAIN/privkey.pem" "$DEPLOY_PATH/nginx/ssl/"

# Restart nginx
docker-compose start nginx

echo "Certificate renewed successfully"
EOF

chmod +x /opt/raindrop-mcp/renew-cert.sh

# Add cron job for automatic renewal (runs daily, certbot will only renew if needed)
(crontab -l 2>/dev/null; echo "0 3 * * * /opt/raindrop-mcp/renew-cert.sh >> /var/log/certbot-renew.log 2>&1") | crontab -

echo -e "${GREEN}Automatic renewal configured (runs daily at 3 AM)${NC}"

# Print summary
echo -e "\n${GREEN}=====================================\nSSL setup completed successfully!\n=====================================${NC}"
echo ""
echo "Domain: $DOMAIN"
echo "Certificate location: /etc/letsencrypt/live/$DOMAIN/"
echo "Nginx SSL directory: /opt/raindrop-mcp/current/nginx/ssl/"
echo ""
echo "Certificate will automatically renew when needed."
echo "Manual renewal: sudo certbot renew"
echo ""
echo -e "${YELLOW}Next step: Deploy your application with ./scripts/deploy.sh${NC}"