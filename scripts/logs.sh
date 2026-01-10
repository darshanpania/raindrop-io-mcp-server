#!/bin/bash

# View logs from remote server

set -euo pipefail

# Load environment
if [ -f ".env" ]; then
    source .env
else
    echo "Error: .env file not found"
    exit 1
fi

SERVICE="${1:-}"

if [ -z "$SERVICE" ]; then
    echo "Viewing all logs..."
    ssh "$SERVER_USER@$SERVER_HOST" "cd $DEPLOY_PATH/current && docker-compose logs -f --tail=100"
else
    echo "Viewing logs for $SERVICE..."
    ssh "$SERVER_USER@$SERVER_HOST" "cd $DEPLOY_PATH/current && docker-compose logs -f --tail=100 $SERVICE"
fi