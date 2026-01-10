#!/bin/bash

# Local Development Script
# Starts the application in development mode with hot reload

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

echo -e "${GREEN}Starting Raindrop MCP Server in development mode...${NC}"
echo ""

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}Creating .env file from .env.example...${NC}"
    cp .env.example .env
    echo -e "${RED}Please edit .env file and add your RAINDROP_API_TOKEN${NC}"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}Docker is not running. Please start Docker and try again.${NC}"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
fi

# Start development environment
echo -e "${YELLOW}Starting Docker containers in development mode...${NC}"
docker-compose -f docker-compose.dev.yml up --build

echo -e "\n${GREEN}Development server started!${NC}"
echo "Access the server at: http://localhost:3000"
echo "Health check: http://localhost:3000/health"