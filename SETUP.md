# Setup Guide

## Prerequisites

- Node.js 18+
- Raindrop API token: https://app.raindrop.io/settings/integrations
- Railway account: https://railway.app

## Local Development

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your Raindrop token
RAINDROP_API_TOKEN=your-token-here

# Start HTTP server
npm run dev:http

# Test
curl http://localhost:3000/health
```

## Production Deployment

### First Time Setup

1. **Add Railway token to GitHub**
   - Get token from Railway dashboard → Settings → Tokens
   - Go to GitHub repo → Settings → Secrets and variables → Actions
   - Create secret: `RAILWAY_TOKEN`

### Deploy

Push to `master` or `main` branch:

```bash
git push origin master
```

GitHub Actions automatically:
- Runs lint, build, and security checks
- Deploys to Railway
- Updates your domain

## Available Endpoints

```
/health     # Health check
/ready      # Readiness probe
/mcp        # Streamable HTTP (MCP 2025+)
/sse        # SSE transport (legacy)
/messages   # SSE messages
```

## Common Commands

```bash
npm run dev:http      # Local development
npm run build         # Build
npm test              # Tests
npm run type-check    # Type check
```

## Troubleshooting

**Deployment failed?** Check GitHub Actions logs (Actions tab → failed workflow)

**Local dev not working?**
```bash
node --version        # Should be 18+
npm run type-check    # Check for errors
npm run dev:http      # Try running
```

**Token issues?**
```bash
cat .env | grep RAINDROP_API_TOKEN
```

## Need Help?

- Issues: https://github.com/darshanpania/raindrop-mcp-remote/issues
- Railway: https://docs.railway.app
- MCP: https://modelcontextprotocol.io
