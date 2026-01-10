#!/bin/bash

# Deployment Test Script
# Tests the deployed application endpoints

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BASE_URL="${1:-https://raindrop.darshanpania.me}"

echo -e "${GREEN}Testing deployment at: $BASE_URL${NC}"
echo ""

# Test health endpoint
echo -e "${YELLOW}Testing /health endpoint...${NC}"
if curl -f -s "$BASE_URL/health" | jq . > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Health check passed${NC}"
    curl -s "$BASE_URL/health" | jq .
else
    echo -e "${RED}✗ Health check failed${NC}"
    exit 1
fi

echo ""

# Test readiness endpoint
echo -e "${YELLOW}Testing /ready endpoint...${NC}"
if curl -f -s "$BASE_URL/ready" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Readiness check passed${NC}"
    curl -s "$BASE_URL/ready" | jq .
else
    echo -e "${RED}✗ Readiness check failed${NC}"
    exit 1
fi

echo ""

# Test liveness endpoint
echo -e "${YELLOW}Testing /live endpoint...${NC}"
if curl -f -s "$BASE_URL/live" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Liveness check passed${NC}"
    curl -s "$BASE_URL/live" | jq .
else
    echo -e "${RED}✗ Liveness check failed${NC}"
    exit 1
fi

echo ""

# Test metrics endpoint
echo -e "${YELLOW}Testing /metrics endpoint...${NC}"
if curl -f -s "$BASE_URL/metrics" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Metrics endpoint accessible${NC}"
    curl -s "$BASE_URL/metrics" | jq .
else
    echo -e "${YELLOW}⚠ Metrics endpoint not accessible (may be restricted)${NC}"
fi

echo ""
echo -e "${GREEN}=====================================\nAll tests passed!\n=====================================${NC}"
echo ""
echo "The deployment is healthy and ready to serve requests."