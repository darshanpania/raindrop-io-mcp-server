# Makefile for Raindrop MCP Server
# Provides convenient commands for development and deployment

.PHONY: help install dev dev-http build start start-http test deploy logs clean docker-dev docker-prod type-check railway-deploy railway-logs

# Default target
.DEFAULT_GOAL := help

## help: Display this help message
help:
	@echo "Raindrop MCP Server - Available Commands:"
	@echo ""
	@echo "Development:"
	@echo "  make install        - Install dependencies"
	@echo "  make dev            - Start stdio server with hot reload"
	@echo "  make dev-http       - Start HTTP server with hot reload"
	@echo "  make build          - Build TypeScript to JavaScript"
	@echo "  make start          - Start stdio server"
	@echo "  make start-http     - Start HTTP server (Railway mode)"
	@echo "  make test           - Run unit tests with Vitest"
	@echo "  make test-watch     - Run tests in watch mode"
	@echo "  make test-coverage  - Run tests with coverage report"
	@echo "  make type-check     - Run TypeScript type checking"
	@echo ""
	@echo "Docker (Local Development):"
	@echo "  make docker-dev     - Start Docker development environment"
	@echo "  make docker-prod    - Start Docker production environment"
	@echo "  make docker-build   - Build Docker image"
	@echo "  make docker-stop    - Stop Docker containers"
	@echo "  make docker-logs    - View Docker logs"
	@echo ""
	@echo "Railway Deployment:"
	@echo "  make railway-deploy - Deploy to Railway"
	@echo "  make railway-logs   - View Railway logs"
	@echo "  make railway-status - Check Railway deployment status"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean          - Clean build artifacts"
	@echo "  make update         - Update dependencies"
	@echo ""

## install: Install npm dependencies
install:
	@echo "Installing dependencies..."
	npm install

## dev: Start stdio development server with hot reload
dev:
	@echo "Starting stdio development server..."
	npm run dev

## dev-http: Start HTTP development server with hot reload
dev-http:
	@echo "Starting HTTP development server..."
	npm run dev:http

## build: Build TypeScript to JavaScript
build:
	@echo "Building application..."
	npm run build

## start: Start stdio server
start: build
	@echo "Starting stdio server..."
	npm start

## start-http: Start HTTP server (Railway mode)
start-http: build
	@echo "Starting HTTP server..."
	npm run start:http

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

## railway-deploy: Deploy to Railway
railway-deploy: build
	@echo "Deploying to Railway..."
	@command -v railway >/dev/null 2>&1 || { echo "Error: Railway CLI not installed. Run: brew install railway"; exit 1; }
	railway up

## railway-logs: View Railway logs
railway-logs:
	@echo "Viewing Railway logs..."
	@command -v railway >/dev/null 2>&1 || { echo "Error: Railway CLI not installed. Run: brew install railway"; exit 1; }
	railway logs

## railway-status: Check Railway deployment status
railway-status:
	@echo "Checking Railway status..."
	@command -v railway >/dev/null 2>&1 || { echo "Error: Railway CLI not installed. Run: brew install railway"; exit 1; }
	railway status

## clean: Clean build artifacts
clean:
	@echo "Cleaning build artifacts..."
	rm -rf build/
	rm -rf node_modules/
	rm -rf coverage/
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
