#!/bin/bash

# Rollback Script
# Rolls back to previous deployment

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment
if [ -f ".env" ]; then
    source .env
else
    echo -e "${RED}Error: .env file not found${NC}"
    exit 1
fi

echo -e "${YELLOW}Starting rollback process...${NC}"
echo "Server: $SERVER_USER@$SERVER_HOST"

ssh "$SERVER_USER@$SERVER_HOST" << 'EOF'
    set -e
    cd /opt/raindrop-mcp
    
    # Find most recent backup
    LATEST_BACKUP=$(ls -t | grep "^backup_" | head -n 1)
    
    if [ -z "$LATEST_BACKUP" ]; then
        echo "No backup found to rollback to"
        exit 1
    fi
    
    echo "Rolling back to: $LATEST_BACKUP"
    
    # Stop current deployment
    cd current
    docker-compose down || true
    cd ..
    
    # Swap current with backup
    mv current "failed_$(date +%Y%m%d_%H%M%S)"
    mv "$LATEST_BACKUP" current
    
    # Start rolled back version
    cd current
    docker-compose up -d
    
    echo "Rollback completed successfully"
    docker-compose ps
EOF

echo -e "\n${GREEN}Rollback completed!${NC}"