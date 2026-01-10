#!/bin/bash

# Server Setup Script for Raindrop MCP Server
# Run this script on the target server to prepare it for deployment

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Raindrop MCP Server - Server Setup${NC}"
echo "This script will prepare your server for deployment"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}Please run as root (use sudo)${NC}"
    exit 1
fi

# Update system
echo -e "${YELLOW}Updating system packages...${NC}"
apt-get update
apt-get upgrade -y

# Install Docker
echo -e "\n${YELLOW}Installing Docker...${NC}"
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    
    # Add current user to docker group
    usermod -aG docker "${SUDO_USER:-$USER}"
    
    echo -e "${GREEN}Docker installed successfully${NC}"
else
    echo -e "${GREEN}Docker already installed${NC}"
fi

# Install Docker Compose
echo -e "\n${YELLOW}Installing Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE_VERSION="2.24.0"
    curl -L "https://github.com/docker/compose/releases/download/v${DOCKER_COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    echo -e "${GREEN}Docker Compose installed successfully${NC}"
else
    echo -e "${GREEN}Docker Compose already installed${NC}"
fi

# Install useful utilities
echo -e "\n${YELLOW}Installing utilities...${NC}"
apt-get install -y \
    curl \
    wget \
    git \
    vim \
    htop \
    ufw \
    certbot \
    python3-certbot-nginx

# Configure firewall
echo -e "\n${YELLOW}Configuring firewall...${NC}"
ufw --force enable
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow http
ufw allow https
ufw allow 3000/tcp comment 'MCP Health Check'
echo -e "${GREEN}Firewall configured${NC}"

# Create deployment directory
echo -e "\n${YELLOW}Creating deployment directory...${NC}"
DEPLOY_USER="${SUDO_USER:-$USER}"
DEPLOY_PATH="/opt/raindrop-mcp"
mkdir -p "$DEPLOY_PATH"
chown -R "$DEPLOY_USER:$DEPLOY_USER" "$DEPLOY_PATH"
echo -e "${GREEN}Deployment directory created: $DEPLOY_PATH${NC}"

# Create systemd service (optional, for non-Docker deployment)
echo -e "\n${YELLOW}Creating systemd service template...${NC}"
cat > /etc/systemd/system/raindrop-mcp.service << 'EOF'
[Unit]
Description=Raindrop MCP Server
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/raindrop-mcp/current
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
User=raindrop

[Install]
WantedBy=multi-user.target
EOF

echo -e "${GREEN}Systemd service created${NC}"

# Setup log rotation
echo -e "\n${YELLOW}Setting up log rotation...${NC}"
cat > /etc/logrotate.d/raindrop-mcp << 'EOF'
/opt/raindrop-mcp/current/nginx/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 nginx nginx
    sharedscripts
    postrotate
        docker-compose -f /opt/raindrop-mcp/current/docker-compose.yml exec nginx nginx -s reload > /dev/null 2>&1 || true
    endscript
}
EOF

echo -e "${GREEN}Log rotation configured${NC}"

# Print summary
echo -e "\n${GREEN}=====================================\nServer setup completed successfully!\n=====================================${NC}"
echo -e "\nNext steps:"
echo "1. Configure DNS to point raindrop.darshanpania.me to this server"
echo "2. Run ./scripts/setup-ssl.sh to configure SSL certificates"
echo "3. Run ./scripts/deploy.sh to deploy the application"
echo ""
echo "Deployment path: $DEPLOY_PATH"
echo "Deployment user: $DEPLOY_USER"
echo ""
echo -e "${YELLOW}Note: You may need to log out and back in for Docker group changes to take effect${NC}"