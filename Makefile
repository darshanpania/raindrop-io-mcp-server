# Makefile for Raindrop MCP Server
# Provides convenient commands for development and deployment

.PHONY: help install dev build start test deploy rollback logs clean docker-dev docker-prod setup-server setup-ssl type-check

# Default target
.DEFAULT_GOAL := help

## help: Display this help message
help:
	@echo "Raindrop MCP Server - Available Commands:"
	@echo ""
	@echo "Development:"
	@echo "  make install        - Install dependencies"
	@echo "  make dev            - Start development server with hot reload"
	@echo "  make build          - Build TypeScript to JavaScript"
	@echo "  make start          - Start production server"
	@echo "  make test           - Run unit tests with Vitest"
	@echo "  make test-watch     - Run tests in watch mode"
	@echo "  make test-coverage  - Run tests with coverage report"
	@echo "  make type-check     - Run TypeScript type checking"
	@echo ""
	@echo "Docker:"
	@echo "  make docker-dev     - Start Docker development environment"
	@echo "  make docker-prod    - Start Docker production environment"
	@echo "  make docker-build   - Build Docker image"
	@echo "  make docker-stop    - Stop Docker containers"
	@echo "  make docker-logs    - View Docker logs"
	@echo ""
	@echo "Deployment:"
	@echo "  make setup-server   - Setup production server (run once)"
	@echo "  make setup-ssl      - Setup SSL certificates"
	@echo "  make deploy         - Deploy to production"
	@echo "  make rollback       - Rollback to previous deployment"
	@echo "  make logs           - View production logs"
	@echo "  make test-deploy    - Test production deployment"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean          - Clean build artifacts"
	@echo "  make update         - Update dependencies"
	@echo ""

## install: Install npm dependencies
install:
	@echo "Installing dependencies..."
	npm install

## dev: Start development server with hot reload
dev:
	@echo "Starting development server..."
	npm run dev

## build: Build TypeScript to JavaScript
build:
	@echo "Building application..."
	npm run build

## start: Start production server
start: build
	@echo "Starting production server..."
	npm start

## test: Run unit tests
test:
	@echo "Running tests..."
	npm test

## test-watch: Run tests in watch mode
test-watch:
	@echo "Running tests in watch mode..."
	npm run test:watch

## test-coverage: Run tests with coverage
test-coverage:
	@echo "Running tests with coverage..."
	npm run test:coverage

## type-check: Run TypeScript type checking
type-check:
	@echo "Running type check..."
	npm run type-check

## docker-dev: Start Docker development environment
docker-dev:
	@echo "Starting Docker development environment..."
	@if [ ! -f .env ]; then \
		echo "Creating .env from .env.example..."; \
		cp .env.example .env; \
		echo "Please edit .env and add your RAINDROP_API_TOKEN"; \
		exit 1; \
	fi
	docker-compose -f docker-compose.dev.yml up --build

## docker-prod: Start Docker production environment
docker-prod:
	@echo "Starting Docker production environment..."
	@if [ ! -f .env ]; then \
		echo "Error: .env file not found. Copy from .env.example and configure."; \
		exit 1; \
	fi
	docker-compose up -d --build
	docker-compose ps

## docker-build: Build Docker image
docker-build:
	@echo "Building Docker image..."
	docker build -t raindrop-mcp-server:latest .

## docker-stop: Stop Docker containers
docker-stop:
	@echo "Stopping Docker containers..."
	docker-compose down

## docker-logs: View Docker logs
docker-logs:
	@echo "Viewing Docker logs..."
	docker-compose logs -f

## setup-server: Setup production server
setup-server:
	@echo "Setting up production server..."
	@if [ -z "$$SERVER_HOST" ] || [ -z "$$SERVER_USER" ]; then \
		echo "Error: SERVER_HOST and SERVER_USER must be set in .env"; \
		exit 1; \
	fi
	chmod +x scripts/setup-server.sh
	scp scripts/setup-server.sh $$SERVER_USER@$$SERVER_HOST:/tmp/
	@echo "Now SSH to your server and run: sudo bash /tmp/setup-server.sh"

## setup-ssl: Setup SSL certificates
setup-ssl:
	@echo "Setting up SSL certificates..."
	@if [ -z "$$SERVER_HOST" ] || [ -z "$$SERVER_USER" ] || [ -z "$$SSL_EMAIL" ]; then \
		echo "Error: SERVER_HOST, SERVER_USER, and SSL_EMAIL must be set in .env"; \
		exit 1; \
	fi
	chmod +x scripts/setup-ssl.sh
	scp scripts/setup-ssl.sh $$SERVER_USER@$$SERVER_HOST:/tmp/
	@echo "Now SSH to your server and run: sudo bash /tmp/setup-ssl.sh $$DOMAIN $$SSL_EMAIL"

## deploy: Deploy to production
deploy:
	@echo "Deploying to production..."
	@if [ ! -f .env ]; then \
		echo "Error: .env file not found. Copy from .env.example and configure."; \
		exit 1; \
	fi
	chmod +x scripts/deploy.sh
	./scripts/deploy.sh production

## rollback: Rollback to previous deployment
rollback:
	@echo "Rolling back deployment..."
	@if [ ! -f .env ]; then \
		echo "Error: .env file not found."; \
		exit 1; \
	fi
	chmod +x scripts/rollback.sh
	./scripts/rollback.sh

## logs: View production logs
logs:
	@echo "Viewing production logs..."
	@if [ ! -f .env ]; then \
		echo "Error: .env file not found."; \
		exit 1; \
	fi
	chmod +x scripts/logs.sh
	./scripts/logs.sh

## test-deploy: Test production deployment
test-deploy:
	@echo "Testing production deployment..."
	@if [ -z "$$SERVER_HOST" ]; then \
		echo "Error: SERVER_HOST must be set in .env"; \
		exit 1; \
	fi
	chmod +x scripts/test-deployment.sh
	./scripts/test-deployment.sh https://$$SERVER_HOST

## clean: Clean build artifacts
clean:
	@echo "Cleaning build artifacts..."
	rm -rf build/
	rm -rf node_modules/
	rm -rf coverage/
	rm -rf nginx/logs/*.log
	@echo "Clean complete"

## update: Update dependencies
update:
	@echo "Updating dependencies..."
	npm update
	npm audit fix
	@echo "Dependencies updated"

# Load environment variables from .env if it exists
ifneq (,$(wildcard .env))
	include .env
	export
endif
