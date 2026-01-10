#!/bin/bash

# Production Deployment Script for Raindrop MCP Server
# Usage: ./scripts/deploy.sh [environment]
# Environment: production (default) | staging

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT="${1:-production}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Load environment variables
if [ -f "$PROJECT_DIR/.env" ]; then
    source "$PROJECT_DIR/.env"
else
    echo -e "${RED}Error: .env file not found${NC}"
    echo "Please create .env file from .env.example"
    exit 1
fi

# Validate required variables
required_vars=("SERVER_HOST" "SERVER_USER" "DEPLOY_PATH" "RAINDROP_API_TOKEN")
for var in "${required_vars[@]}"; do
    if [ -z "${!var:-}" ]; then
        echo -e "${RED}Error: $var is not set in .env file${NC}"
        exit 1
    fi
done

echo -e "${GREEN}Starting deployment to $ENVIRONMENT environment...${NC}"
echo "Server: $SERVER_USER@$SERVER_HOST"
echo "Deploy path: $DEPLOY_PATH"

# Test SSH connection
echo -e "\n${YELLOW}Testing SSH connection...${NC}"
if ! ssh -q -o ConnectTimeout=5 "$SERVER_USER@$SERVER_HOST" exit; then
    echo -e "${RED}Error: Cannot connect to server${NC}"
    exit 1
fi
echo -e "${GREEN}SSH connection successful${NC}"

# Create deployment directory on server
echo -e "\n${YELLOW}Creating deployment directory...${NC}"
ssh "$SERVER_USER@$SERVER_HOST" "mkdir -p $DEPLOY_PATH"

# Build locally
echo -e "\n${YELLOW}Building application locally...${NC}"
cd "$PROJECT_DIR"
npm run build

# Create deployment package
echo -e "\n${YELLOW}Creating deployment package...${NC}"
TMP_DIR=$(mktemp -d)
TAR_FILE="$TMP_DIR/raindrop-mcp-deployment.tar.gz"

tar -czf "$TAR_FILE" \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='*.log' \
    --exclude='.env' \
    --exclude='config.json' \
    build/ \
    package*.json \
    docker-compose.yml \
    Dockerfile \
    nginx/ \
    scripts/

echo -e "${GREEN}Deployment package created${NC}"

# Upload to server
echo -e "\n${YELLOW}Uploading to server...${NC}"
scp "$TAR_FILE" "$SERVER_USER@$SERVER_HOST:$DEPLOY_PATH/deployment.tar.gz"

# Extract and deploy on server
echo -e "\n${YELLOW}Extracting and deploying on server...${NC}"
ssh "$SERVER_USER@$SERVER_HOST" << EOF
    set -e
    cd $DEPLOY_PATH
    
    # Backup current deployment
    if [ -d "current" ]; then
        echo "Backing up current deployment..."
        BACKUP_DIR="backup_\$(date +%Y%m%d_%H%M%S)"
        mv current \$BACKUP_DIR
        echo "Backup created: \$BACKUP_DIR"
    fi
    
    # Extract new deployment
    mkdir -p current
    tar -xzf deployment.tar.gz -C current
    rm deployment.tar.gz
    
    # Install dependencies
    cd current
    echo "Installing production dependencies..."
    npm ci --only=production
    
    # Create .env file
    echo "Creating environment configuration..."
    cat > .env << 'ENVEOF'
RAINDROP_API_TOKEN=$RAINDROP_API_TOKEN
DEFAULT_COLLECTION=${DEFAULT_COLLECTION:-1}
MAX_RESULTS=${MAX_RESULTS:-50}
HEALTH_CHECK_PORT=3000
LOG_LEVEL=${LOG_LEVEL:-info}
NODE_ENV=production
ENVEOF
    
    # Stop existing containers
    echo "Stopping existing containers..."
    docker-compose down || true
    
    # Build and start new containers
    echo "Building and starting Docker containers..."
    docker-compose build --no-cache
    docker-compose up -d
    
    # Wait for health check
    echo "Waiting for health check..."
    sleep 10
    
    # Verify deployment
    if docker-compose ps | grep -q "Up"; then
        echo "Deployment successful!"
        docker-compose ps
    else
        echo "Deployment failed! Containers not running."
        docker-compose logs --tail=50
        exit 1
    fi
EOF

# Cleanup
rm -rf "$TMP_DIR"

echo -e "\n${GREEN}Deployment completed successfully!${NC}"
echo -e "\nYou can check the status with:"
echo "  ssh $SERVER_USER@$SERVER_HOST 'cd $DEPLOY_PATH/current && docker-compose ps'"
echo -e "\nView logs with:"
echo "  ssh $SERVER_USER@$SERVER_HOST 'cd $DEPLOY_PATH/current && docker-compose logs -f'"
echo -e "\nCheck health:"
echo "  curl https://$SERVER_HOST/health"