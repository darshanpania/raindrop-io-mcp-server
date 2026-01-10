# Raindrop.io MCP Server for Poke

A Model Context Protocol (MCP) server that integrates with Raindrop.io, providing seamless access to your bookmarks and collections for AI assistants like Poke.

[![CI/CD Pipeline](https://github.com/darshanpania/raindrop-mcp-remote/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/darshanpania/raindrop-mcp-remote/actions/workflows/ci-cd.yml)
[![Docker](https://github.com/darshanpania/raindrop-mcp-remote/actions/workflows/docker-publish.yml/badge.svg)](https://github.com/darshanpania/raindrop-mcp-remote/actions/workflows/docker-publish.yml)

## Purpose

This MCP server enables AI assistants to:
- Search and retrieve bookmarks from your Raindrop.io account
- Access bookmark collections and tags
- Create new bookmarks
- Organize and manage your bookmark library
- Provide context-aware bookmark recommendations

## Features

- 🔖 Full access to Raindrop.io bookmarks
- 📁 Collection management
- 🏷️ Tag-based organization
- 🔍 Advanced search capabilities
- ⚡ Fast and efficient API integration
- 🔐 Secure authentication
- 🐳 Docker support for easy deployment
- 🔄 CI/CD with GitHub Actions
- 📊 Health monitoring and metrics
- 🔒 Production-ready with HTTPS support

## Quick Start

### Prerequisites

- Node.js 18 or higher
- A Raindrop.io account
- Raindrop.io API token (get it from https://app.raindrop.io/settings/integrations)

### Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/darshanpania/raindrop-mcp-remote.git
   cd raindrop-mcp-remote
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure your API credentials:**
   ```bash
   cp .env.example .env
   # Edit .env and add your RAINDROP_API_TOKEN
   ```

   Or create `config.json`:
   ```bash
   cp config.json.template config.json
   # Edit config.json and add your API token
   ```

4. **Build the project:**
   ```bash
   npm run build
   ```

5. **Start the server:**
   ```bash
   npm start
   ```

### Using Docker (Recommended)

```bash
# Development mode with hot reload
docker-compose -f docker-compose.dev.yml up

# Production mode
docker-compose up -d
```

## Production Deployment

### Deployed Instance

Production instance running at: **https://raindrop.darshanpania.me**

Endpoints:
- `/` - Service information
- `/mcp` - MCP protocol endpoint
- `/health` - Health check
- `/ready` - Readiness probe
- `/live` - Liveness probe
- `/metrics` - Performance metrics

### Deploy Your Own

See comprehensive deployment guides:
- **[Production Deployment Guide](docs/DEPLOYMENT.md)** - Complete deployment walkthrough
- **[DNS & HTTPS Setup](docs/DNS-HTTPS-SETUP.md)** - Configure domain and SSL
- **[Production README](docs/PRODUCTION-README.md)** - Quick reference for production

**Quick Deploy:**

```bash
# 1. Setup server
./scripts/setup-server.sh

# 2. Configure DNS (point to your server IP)
# See docs/DNS-HTTPS-SETUP.md

# 3. Setup SSL
./scripts/setup-ssl.sh your-domain.com your-email@example.com

# 4. Deploy
cp .env.example .env
# Edit .env with your configuration
./scripts/deploy.sh production
```

## Usage

### Using with Poke

Add this server to your Poke MCP configuration:

```json
{
  "mcpServers": {
    "raindrop": {
      "command": "node",
      "args": ["/path/to/raindrop-mcp-remote/build/index.js"],
      "env": {
        "RAINDROP_API_TOKEN": "your-api-token-here",
        "LOG_LEVEL": "info",
        "HEALTH_CHECK_PORT": "3000"
      }
    }
  }
}
```

### Using Remote Instance

Connect to the deployed instance at `raindrop.darshanpania.me/mcp`

## Available Tools

Once connected, your AI assistant will have access to:

- `search_bookmarks` - Search through your bookmarks
- `get_collections` - List all collections
- `get_bookmark` - Get details of a specific bookmark
- `create_bookmark` - Save a new bookmark
- `get_tags` - List all tags
- `filter_by_tag` - Filter bookmarks by tag

## Configuration

### Environment Variables

```bash
# Required
RAINDROP_API_TOKEN=your-raindrop-api-token

# Optional
DEFAULT_COLLECTION=-1        # Default collection for new bookmarks (-1 = Unsorted)
MAX_RESULTS=50               # Maximum results per query
HEALTH_CHECK_PORT=3000       # Port for health check endpoint
LOG_LEVEL=info               # Logging level: debug, info, warn, error
NODE_ENV=production          # Environment: development, production
```

### Configuration File (config.json)

```json
{
  "raindropApiToken": "your-api-token-here",
  "defaultCollection": -1,
  "maxResults": 50,
  "healthCheckPort": 3000,
  "logLevel": "info"
}
```

## Development

### Project Structure

```
raindrop-mcp-remote/
├── src/
│   ├── index.ts              # Main MCP server implementation
│   └── health.ts             # Health check script
├── scripts/
│   ├── deploy.sh             # Production deployment
│   ├── setup-server.sh       # Server setup
│   ├── setup-ssl.sh          # SSL configuration
│   ├── rollback.sh           # Rollback deployment
│   └── test-deployment.sh    # Test endpoints
├── nginx/
│   ├── nginx.conf            # Nginx configuration
│   └── conf.d/               # Site configurations
├── .github/
│   └── workflows/            # CI/CD pipelines
├── docs/                     # Documentation
├── Dockerfile                # Production container
├── Dockerfile.dev            # Development container
├── docker-compose.yml        # Production compose
├── docker-compose.dev.yml    # Development compose
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
└── README.md                 # This file
```

### Scripts

```bash
# Development
npm run dev           # Start with hot reload
npm run build         # Build TypeScript
npm run type-check    # Type checking only

# Production
npm start             # Run built application
npm run health-check  # Run health check

# Deployment
./scripts/deploy.sh production     # Deploy to production
./scripts/local-dev.sh             # Local Docker development
./scripts/test-deployment.sh       # Test deployment
./scripts/rollback.sh              # Rollback to previous version
./scripts/logs.sh                  # View logs
```

### Docker Commands

```bash
# Build image
docker build -t raindrop-mcp-server .

# Run container
docker run -d \
  -e RAINDROP_API_TOKEN=your-token \
  -p 3000:3000 \
  raindrop-mcp-server

# Development with docker-compose
docker-compose -f docker-compose.dev.yml up

# Production with docker-compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Monitoring & Health Checks

### Health Check Endpoints

```bash
# Detailed health check
curl http://localhost:3000/health | jq

# Readiness check
curl http://localhost:3000/ready

# Liveness check
curl http://localhost:3000/live

# Metrics
curl http://localhost:3000/metrics | jq
```

### Example Health Response

```json
{
  "status": "healthy",
  "timestamp": "2024-01-10T10:30:00.000Z",
  "services": {
    "mcpServer": "up",
    "raindropApi": "up"
  },
  "uptime": 3600.5,
  "memory": {
    "rss": 52428800,
    "heapTotal": 20971520,
    "heapUsed": 15728640
  }
}
```

## CI/CD

### GitHub Actions Workflows

- **CI/CD Pipeline** - Automated testing, building, and deployment
- **Docker Publish** - Build and publish Docker images
- **Dependabot** - Automated dependency updates

### Automated Deployment

Push to `main` branch automatically:
1. Runs linting and type checking
2. Builds the application
3. Runs security scans
4. Builds and publishes Docker image
5. Deploys to production server
6. Runs deployment tests

### Manual Deployment

Trigger from GitHub Actions tab or:

```bash
gh workflow run ci-cd.yml
```

## Security

### Best Practices Implemented

✅ Non-root user in Docker containers
✅ SSL/TLS encryption (Let's Encrypt)
✅ Security headers (X-Frame-Options, CSP, etc.)
✅ Firewall configuration (UFW)
✅ Regular security updates (Dependabot)
✅ Secrets management via environment variables
✅ Container vulnerability scanning (Trivy)
✅ Automated security scanning in CI/CD

### Security Recommendations

- Never commit `.env` or `config.json` files
- Keep API tokens secure and rotate regularly
- Use GitHub Secrets for CI/CD
- Monitor security advisories
- Apply security updates promptly
- Review access logs regularly

## Troubleshooting

### Common Issues

**Health check fails:**
```bash
# Check if server is running
curl http://localhost:3000/health

# Check logs
docker-compose logs raindrop-mcp

# Verify Raindrop API
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://api.raindrop.io/rest/v1/user
```

**Container won't start:**
```bash
# Check logs
docker-compose logs

# Verify environment variables
docker-compose config

# Rebuild
docker-compose up --build
```

**SSL certificate issues:**
```bash
# Check certificate
sudo certbot certificates

# Renew manually
sudo certbot renew

# Test SSL
curl -vI https://your-domain.com
```

See [Troubleshooting Guide](docs/DEPLOYMENT.md#troubleshooting) for more details.

## API Reference

- [Raindrop.io API Documentation](https://developer.raindrop.io/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)

## Documentation

- [Production Deployment Guide](docs/DEPLOYMENT.md)
- [DNS & HTTPS Setup](docs/DNS-HTTPS-SETUP.md)
- [Production Quick Reference](docs/PRODUCTION-README.md)

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - feel free to use this project for your own purposes.

See [LICENSE](LICENSE) file for details.

## Support

For issues or questions:
- 📝 [Open an issue](https://github.com/darshanpania/raindrop-mcp-remote/issues)
- 📧 Email: admin@darshanpania.me
- 📖 Check [documentation](docs/)
- 🐛 [Report bugs](https://github.com/darshanpania/raindrop-mcp-remote/issues/new)

## Acknowledgments

- Built with ❤️ for seamless bookmark management in AI workflows
- Powered by [Raindrop.io](https://raindrop.io)
- Uses [Model Context Protocol](https://modelcontextprotocol.io/)

---

**Production Instance:** https://raindrop.darshanpania.me
**Repository:** https://github.com/darshanpania/raindrop-mcp-remote
**Maintained by:** Darshan Pania