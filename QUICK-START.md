# Quick Start Guide - Raindrop MCP Server

## TL;DR - Deploy to Railway in 5 Minutes

```bash
# 1. Clone and setup
git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote

# 2. Install Railway CLI
brew install railway  # or: npm i -g @railway/cli

# 3. Login and deploy
railway login
railway init
railway up

# 4. Set environment variables in Railway dashboard
# RAINDROP_API_TOKEN=your-token-here

# 5. Verify
curl https://your-app.railway.app/health | jq
```

## Local Development (Docker)

```bash
# Copy environment file
cp .env.example .env
vim .env  # Add RAINDROP_API_TOKEN

# Start development environment
docker-compose -f docker-compose.dev.yml up

# Test health endpoint
curl http://localhost:3000/health | jq
```

## Local Development (npm)

```bash
# Install dependencies
npm install

# Add your API token
cp .env.example .env
vim .env  # Add your Raindrop API token

# Start HTTP server (Railway mode)
npm run dev:http

# Or start stdio server (local MCP mode)
npm run dev
```

## What You Need

### Before Starting

1. **Raindrop API Token**: Get from https://app.raindrop.io/settings/integrations
2. **Railway Account**: Sign up at https://railway.app (free tier available)

### Tools

- Node.js 18+
- Railway CLI (for deployment)
- Docker & Docker Compose (optional, for local dev)

## Project Structure

```
raindrop-mcp-remote/
├── src/
│   ├── index.ts          # Stdio MCP server (local use)
│   ├── http-server.ts    # HTTP/SSE server (Railway)
│   ├── server.ts         # MCP server logic
│   ├── raindrop.ts       # Raindrop API client
│   └── core.ts           # Logger, Config, Cache
├── Dockerfile.railway    # Railway deployment
├── railway.json          # Railway configuration
├── docker-compose.yml    # Local Docker setup
└── .env.example          # Environment template
```

## Environment Variables

```bash
# Required
RAINDROP_API_TOKEN=your-token-here

# Optional
PORT=3000                 # Railway sets this automatically
DEFAULT_COLLECTION=-1     # -1 = Unsorted
MAX_RESULTS=50            # Results per query
LOG_LEVEL=info            # error, warn, info, debug, trace
```

## Available Endpoints (HTTP Mode)

```
https://your-app.railway.app/
├── /           # Health check (same as /health)
├── /health     # Full health check
├── /ready      # Readiness probe
├── /sse        # SSE endpoint for MCP connections
└── /messages   # POST endpoint for MCP messages
```

## Railway Deployment

### First Time Setup

```bash
# Install Railway CLI
brew install railway
# or: npm i -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Deploy
railway up
```

### Set Environment Variables

In Railway dashboard:
1. Go to your project → Variables
2. Add `RAINDROP_API_TOKEN` with your token
3. Optionally add `LOG_LEVEL=info`

### Redeploy After Changes

```bash
railway up
```

## Health Check

```bash
# Check if service is healthy
curl https://your-app.railway.app/health | jq

# Expected response
{
  "status": "healthy",
  "service": "raindrop-mcp-server",
  "version": "1.0.0",
  "timestamp": "2024-01-10T12:00:00.000Z"
}
```

## Common Commands

```bash
# Local development (HTTP mode for testing)
npm run dev:http

# Local development (stdio mode)
npm run dev

# Build
npm run build

# Run tests
npm test

# Deploy to Railway
railway up

# View Railway logs
railway logs
```

## Troubleshooting

### Service not responding
```bash
# Check Railway logs
railway logs

# Check deployment status
railway status
```

### API token issues
```bash
# Verify token is set in Railway
railway variables

# Test token locally
curl -H "Authorization: Bearer YOUR_TOKEN" https://api.raindrop.io/rest/v1/user
```

### Build failures
```bash
# Build locally first
npm run build

# Check for TypeScript errors
npm run type-check
```

## Need Help?

- **Docker Guide**: [DOCKER.md](DOCKER.md)
- **Security Guide**: [SECURITY.md](SECURITY.md)
- **Issues**: https://github.com/darshanpania/raindrop-mcp-remote/issues
- **Railway Docs**: https://docs.railway.app

---

**Ready to deploy?** Run `railway up` and you're live!