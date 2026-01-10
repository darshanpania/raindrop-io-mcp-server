# Quick Start Guide - Raindrop MCP Server

## TL;DR - Deploy in 15 Minutes

```bash
# 1. Clone and setup
git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote
chmod +x scripts/*.sh

# 2. Configure
cp .env.example .env
vim .env  # Add your tokens and server details

# 3. Setup server (one-time)
scp scripts/setup-server.sh user@your-server:/tmp/
ssh user@your-server 'sudo bash /tmp/setup-server.sh'

# 4. Configure DNS (point raindrop.darshanpania.me to your server)
# Wait for DNS propagation (5-60 minutes)

# 5. Setup SSL
scp scripts/setup-ssl.sh user@your-server:/tmp/
ssh user@your-server 'sudo bash /tmp/setup-ssl.sh raindrop.darshanpania.me your-email@example.com'

# 6. Deploy
./scripts/deploy.sh production

# 7. Verify
curl https://raindrop.darshanpania.me/health | jq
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
cp config.json.template config.json
vim config.json  # Add your Raindrop API token

# Start development server with hot reload
npm run dev

# In another terminal, test
curl http://localhost:3000/health | jq
```

## What You Need

### Before Starting

1. **Server**: Ubuntu 20.04+ with 1GB RAM, 10GB disk
2. **Raindrop API Token**: Get from https://app.raindrop.io/settings/integrations
3. **Domain**: raindrop.darshanpania.me or your own domain
4. **SSH Access**: To your server with key-based authentication

### Tools

- Node.js 18+
- Docker & Docker Compose
- Git
- SSH client

## Project Structure

```
raindrop-mcp-remote/
├── src/index.ts              # Main application
├── scripts/                  # Deployment scripts
├── nginx/                    # Nginx configuration
├── docs/                     # Documentation
├── Dockerfile                # Production container
├── docker-compose.yml        # Production setup
└── .env.example              # Environment template
```

## Environment Variables

```bash
# Required
RAINDROP_API_TOKEN=your-token-here

# Optional
DEFAULT_COLLECTION=-1     # -1 = Unsorted
MAX_RESULTS=50            # Results per query
LOG_LEVEL=info            # debug, info, warn, error
```

## Available Endpoints

```
https://raindrop.darshanpania.me/
├── /health      # Full health check
├── /ready       # Readiness probe
├── /live        # Liveness probe
├── /metrics     # Performance metrics
└── /mcp         # MCP protocol endpoint
```

## Common Commands

```bash
# Deploy
./scripts/deploy.sh production

# View logs
./scripts/logs.sh

# Test deployment
./scripts/test-deployment.sh https://raindrop.darshanpania.me

# Rollback
./scripts/rollback.sh

# Local development
npm run dev
```

## Health Check

```bash
# Check if service is healthy
curl https://raindrop.darshanpania.me/health | jq

# Expected response
{
  "status": "healthy",
  "services": {
    "mcpServer": "up",
    "raindropApi": "up"
  }
}
```

## Troubleshooting

### Service not responding
```bash
# Check container status
ssh user@server 'cd /opt/raindrop-mcp/current && docker-compose ps'

# View logs
./scripts/logs.sh

# Restart
ssh user@server 'cd /opt/raindrop-mcp/current && docker-compose restart'
```

### SSL issues
```bash
# Check certificate
ssh user@server 'sudo certbot certificates'

# Renew certificate
ssh user@server 'sudo certbot renew'
```

### DNS not working
```bash
# Check DNS
dig raindrop.darshanpania.me

# Wait for propagation (can take up to 48 hours)
# Use https://dnschecker.org to check globally
```

## Need Help?

- **Full Guide**: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- **DNS & SSL**: [docs/DNS-HTTPS-SETUP.md](docs/DNS-HTTPS-SETUP.md)
- **Production Ops**: [docs/PRODUCTION-README.md](docs/PRODUCTION-README.md)
- **Checklist**: [DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md)
- **Issues**: https://github.com/darshanpania/raindrop-mcp-remote/issues
- **Email**: admin@darshanpania.me

## GitHub Actions (Automated)

### Setup Once

1. Go to repository settings → Secrets
2. Add required secrets (see docs/DEPLOYMENT.md)
3. Push to `main` branch
4. GitHub Actions automatically deploys

### Monitor

- View at: https://github.com/darshanpania/raindrop-mcp-remote/actions
- Email notifications for failures
- Automatic rollback on failure

## Next Steps

After deployment:

1. ✅ Set up monitoring (UptimeRobot, Pingdom)
2. ✅ Configure alerts for downtime
3. ✅ Bookmark health check URL
4. ✅ Test MCP integration with Poke
5. ✅ Review logs weekly
6. ✅ Update dependencies monthly

## Production URL

**Live Instance**: https://raindrop.darshanpania.me

Test it:
```bash
curl https://raindrop.darshanpania.me/health | jq
```

---

**Ready to deploy?** Start with the [Deployment Checklist](DEPLOYMENT-CHECKLIST.md)!