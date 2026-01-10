.PHONY: help build up down restart logs clean test dev prod install

# Default target
help:
	@echo "Raindrop MCP Server - Available commands:"
	@echo ""
	@echo "  make build      - Build Docker image"
	@echo "  make up         - Start the server in detached mode"
	@echo "  make down       - Stop and remove containers"
	@echo "  make restart    - Restart the server"
	@echo "  make logs       - View server logs (follow mode)"
	@echo "  make clean      - Clean up Docker resources"
	@echo "  make test       - Run tests (coming soon)"
	@echo "  make dev        - Start in development mode"
	@echo "  make prod       - Start in production mode"
	@echo "  make install    - Install dependencies locally"
	@echo "  make shell      - Open shell in running container"
	@echo "  make status     - Show container status"
	@echo ""

# Build the Docker image
build:
	@echo "Building Docker image..."
	docker-compose build

# Build without cache
build-no-cache:
	@echo "Building Docker image (no cache)..."
	docker-compose build --no-cache

# Start the server
up:
	@echo "Starting Raindrop MCP Server..."
	docker-compose up -d
	@echo "Server started! View logs with: make logs"

# Start with logs visible
up-logs:
	@echo "Starting Raindrop MCP Server with logs..."
	docker-compose up

# Stop the server
down:
	@echo "Stopping Raindrop MCP Server..."
	docker-compose down

# Restart the server
restart:
	@echo "Restarting Raindrop MCP Server..."
	docker-compose restart

# View logs
logs:
	@echo "Viewing logs (Ctrl+C to exit)..."
	docker-compose logs -f raindrop-mcp

# Clean up Docker resources
clean:
	@echo "Cleaning up Docker resources..."
	docker-compose down -v
	docker system prune -f

# Clean everything including images
clean-all:
	@echo "Cleaning up all Docker resources..."
	docker-compose down -v --rmi all
	docker system prune -af

# Run tests (placeholder)
test:
	@echo "Running tests..."
	@echo "Tests coming soon!"

# Development mode
dev:
	@echo "Starting in development mode..."
	npm run dev

# Production mode
prod: build up

# Install dependencies locally
install:
	@echo "Installing dependencies..."
	npm install

# Build TypeScript locally
compile:
	@echo "Compiling TypeScript..."
	npm run build

# Type check
type-check:
	@echo "Running type check..."
	npm run type-check

# Open shell in container
shell:
	@echo "Opening shell in container..."
	docker-compose exec raindrop-mcp sh

# Show container status
status:
	@echo "Container status:"
	docker-compose ps

# Show environment variables
env:
	@echo "Environment variables in container:"
	docker-compose exec raindrop-mcp env | grep -E "RAINDROP|NODE_ENV"

# Rebuild and restart
rebuild: down build up

# Pull latest base image
pull:
	@echo "Pulling latest base images..."
	docker-compose pull

# Check Docker and Docker Compose versions
version:
	@echo "Docker version:"
	docker --version
	@echo "Docker Compose version:"
	docker-compose --version

# Validate docker-compose.yml
validate:
	@echo "Validating docker-compose.yml..."
	docker-compose config

# Create .env from template
setup:
	@echo "Setting up environment..."
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo ".env file created from template"; \
		echo "Please edit .env and add your RAINDROP_API_TOKEN"; \
	else \
		echo ".env file already exists"; \
	fi

# Quick start (setup + build + run)
quickstart: setup build up
	@echo ""
	@echo "✅ Raindrop MCP Server is starting!"
	@echo "📝 Edit .env file to add your API token if not done yet"
	@echo "📋 View logs with: make logs"
	@echo "🛑 Stop server with: make down"
