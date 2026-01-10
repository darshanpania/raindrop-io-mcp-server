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
- 🔐 Secure authentication with comprehensive security features
- 📝 Comprehensive logging with 5 log levels
- 🐳 Docker support with multi-stage builds
- 🔧 Environment-based configuration
- ✅ Zod schema validation for input and config
- 🧪 Comprehensive unit tests (85 passing tests with Vitest)
- 🏗️ Modular architecture for maintainability
- 🌐 Production-ready deployment guides
- 🛡️ Security hardening and best practices
- 🔄 CI/CD with GitHub Actions

## Quick Links

📚 **Documentation**
- 🚀 [Quick Start Guide](QUICK-START.md) - Get started in minutes
- 🐳 [Docker Setup Guide](DOCKER.md) - Complete Docker deployment instructions
- 🌐 [DNS & HTTPS Setup](docs/DNS-HTTPS-SETUP.md) - Configure domain and SSL
- 🚀 [Production Deployment](docs/DEPLOYMENT.md) - Full production setup
- 📋 [Deployment Checklist](DEPLOYMENT-CHECKLIST.md) - Pre-flight checklist
- 🛡️ [Security Guide](SECURITY.md) - Comprehensive security documentation
- 📖 [API Reference](https://developer.raindrop.io/) - Raindrop.io API documentation
- 🔧 [MCP Protocol](https://modelcontextprotocol.io/) - Model Context Protocol spec

## Prerequisites

- Node.js 18 or higher (or Docker)
- A Raindrop.io account
- Raindrop.io API token (get it from https://app.raindrop.io/settings/integrations)

## Installation

### Option 1: Using Docker (Recommended)

1. Clone this repository:
   ```bash
   git clone https://github.com/darshanpania/raindrop-mcp-remote.git
   cd raindrop-mcp-remote
   ```

2. Create your environment file:
   ```bash
   cp .env.example .env
   chmod 600 .env  # Secure file permissions
   ```

3. Edit `.env` and add your Raindrop.io API token:
   ```bash
   RAINDROP_API_TOKEN=your-api-token-here
   ```

4. Build and run with Docker Compose:
   ```bash
   # Production mode
   docker-compose up -d

   # Development mode with hot-reload
   docker-compose -f docker-compose.dev.yml up
   ```

5. View logs:
   ```bash
   docker-compose logs -f raindrop-mcp
   ```

**See [DOCKER.md](DOCKER.md) for detailed Docker documentation.**

### Option 2: Manual Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/darshanpania/raindrop-mcp-remote.git
   cd raindrop-mcp-remote
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your API credentials (choose one method):
   
   **Method A: Using config.json**
   ```bash
   cp config.json.template config.json
   chmod 600 config.json
   # Edit config.json with your API token
   ```
   
   **Method B: Using environment variables (recommended)**
   ```bash
   cp .env.example .env
   chmod 600 .env
   # Edit .env with your API token
   ```

4. Build the project:
   ```bash
   npm run build
   ```

## Usage

### Running the Server

#### With Docker
```bash
# Start the server
docker-compose up -d

# Stop the server
docker-compose down

# Restart the server
docker-compose restart

# View logs
docker-compose logs -f
```

#### Using Make (if available)
```bash
make docker-prod   # Start in production mode
make docker-dev    # Start in development mode
make docker-logs   # View logs
make docker-stop   # Stop server
make test          # Run tests
```

#### Without Docker
```bash
# Production mode
npm start

# Development mode with hot-reload
npm run dev
```

### Using with Poke

Add this server to your Poke MCP configuration:

#### For stdio transport (default):
```json
{
  "mcpServers": {
    "raindrop": {
      "command": "node",
      "args": ["/path/to/raindrop-mcp-remote/build/index.js"],
      "env": {
        "RAINDROP_API_TOKEN": "your-api-token-here",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

#### For Docker-based deployment:
```json
{
  "mcpServers": {
    "raindrop": {
      "command": "docker",
      "args": [
        "exec",
        "-i",
        "raindrop-mcp-server",
        "node",
        "build/index.js"
      ]
    }
  }
}
```

## Available Tools

Once connected, your AI assistant will have access to:

- **`search_bookmarks`** - Search through your bookmarks
  - Parameters: `query` (required), `collectionId` (optional)
  
- **`get_collections`** - List all collections
  - No parameters required
  
- **`get_bookmark`** - Get details of a specific bookmark
  - Parameters: `bookmarkId` (required)
  
- **`create_bookmark`** - Save a new bookmark
  - Parameters: `url` (required), `title` (required), `tags` (optional), `note` (optional), `collectionId` (optional)
  
- **`get_tags`** - List all tags
  - No parameters required
  
- **`filter_by_tag`** - Filter bookmarks by tag
  - Parameters: `tag` (required)

## Configuration

### Environment Variables

The server can be configured using environment variables (see `.env.example` for all options):

**Required:**
- `RAINDROP_API_TOKEN` - Your Raindrop.io API token

**Optional:**
- `NODE_ENV` - Environment mode (development/production) - default: `production`
- `LOG_LEVEL` - Logging level (error/warn/info/debug/trace) - default: `info`
- `LOG_JSON` - Enable JSON formatted logs - default: `false`
- `LOG_TIMESTAMPS` - Include timestamps in logs - default: `true`
- `DEFAULT_COLLECTION` - Default collection ID for new bookmarks - default: `-1` (Unsorted)
- `MAX_RESULTS` - Maximum results per request - default: `50`
- `REQUEST_TIMEOUT` - API request timeout in ms - default: `30000`

### Configuration File

Alternatively, use `config.json` (environment variables take precedence):

```json
{
  "raindropApiToken": "your-api-token-here",
  "defaultCollection": -1,
  "maxResults": 50,
  "requestTimeout": 30000
}
```

### Logging Levels

The server supports multiple logging levels for comprehensive debugging:

- **`error`** - Only critical error messages
- **`warn`** - Warnings and errors
- **`info`** - General information (default, recommended for production)
- **`debug`** - Detailed debugging information including tool calls
- **`trace`** - Very verbose, includes API requests/responses

Set via environment variable:
```bash
LOG_LEVEL=debug npm start
```

Or in docker-compose.yml:
```yaml
environment:
  - LOG_LEVEL=debug
```

## Development

### Project Structure

```
raindrop-mcp-remote/
├── src/
│   ├── index.ts              # Application entry point (~15 lines)
│   ├── core.ts               # Logger, Config, Errors, Cache (~240 lines)
│   ├── raindrop.ts           # API Client + Tool Handlers (~390 lines)
│   ├── server.ts             # MCP Server + Protocol (~260 lines)
│   └── __tests__/            # Test files
│       ├── core.test.ts      # Core module tests (34 tests)
│       ├── raindrop.test.ts  # API client tests (39 tests)
│       └── server.test.ts    # Server tests (12 tests)
├── build/                    # Compiled JavaScript (gitignored)
├── logs/                     # Log files (gitignored)
├── docs/                     # Documentation
│   ├── DEPLOYMENT.md         # Production deployment guide
│   ├── DNS-HTTPS-SETUP.md    # DNS and SSL setup
│   └── PRODUCTION-README.md  # Production quick reference
├── .env                      # Environment variables (gitignored)
├── .env.example              # Environment template
├── config.json               # Configuration file (gitignored)
├── config.json.template      # Configuration template
├── vitest.config.ts          # Vitest configuration
├── Dockerfile                # Multi-stage Docker build
├── docker-compose.yml        # Docker Compose configuration
├── docker-compose.dev.yml    # Development Docker Compose
├── .dockerignore             # Docker build exclusions
├── Makefile                  # Convenient commands
├── package.json              # Project dependencies
├── tsconfig.json             # TypeScript configuration
├── QUICK-START.md            # Quick start guide
├── DEPLOYMENT-CHECKLIST.md   # Deployment checklist
├── README.md                 # This file
├── DOCKER.md                 # Docker documentation
├── DNS.md                    # DNS setup guide (legacy)
├── DEPLOYMENT.md             # Deployment guide (legacy)
└── SECURITY.md               # Security documentation
```

### Module Architecture

The codebase is organized into focused modules for maintainability and testability:

- **`src/core.ts`** (~240 lines) - Infrastructure
  - Logger with 5 log levels (ERROR, WARN, INFO, DEBUG, TRACE)
  - Configuration loading and validation (Zod schemas)
  - Custom error classes (ConfigError, RaindropAPIError, ValidationError)
  - In-memory Cache with TTL support

- **`src/raindrop.ts`** (~390 lines) - API Integration
  - RaindropClient with Axios configuration
  - All 6 tool handler implementations
  - Input validation schemas (Zod)
  - Response caching for collections and tags

- **`src/server.ts`** (~260 lines) - MCP Protocol
  - MCP tool definitions
  - RaindropMCPServer class
  - Protocol handlers (ListTools, CallTool)
  - Tool routing and error handling

- **`src/index.ts`** (~15 lines) - Entry Point
  - Minimal bootstrap code
  - Server instantiation and startup

### Building

```bash
# Build TypeScript
npm run build

# Type checking only
npm run type-check

# Development mode with watch
npm run dev
```

### Testing

The project includes comprehensive unit tests using Vitest:

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

**Test Coverage:**
- **85 passing tests** covering all core functionality
- Core module: Logger, Config, Cache, Error classes
- API Client: All 6 tool handlers with input validation
- Server: Tool definitions, error handling

**Test Organization:**
- `src/__tests__/core.test.ts` - Infrastructure tests (34 tests)
- `src/__tests__/raindrop.test.ts` - API client and handler tests (39 tests)
- `src/__tests__/server.test.ts` - Server and error tests (12 tests)

**Key Features Tested:**
- Configuration loading from file and environment
- Input validation with Zod schemas
- Response caching with TTL expiration
- Error handling (validation, API, config errors)
- All 6 Raindrop API tool handlers

### Docker Development

```bash
# Build Docker image
docker build -t raindrop-mcp-remote .

# Run development container with hot-reload
docker-compose -f docker-compose.dev.yml up

# Access container shell
docker-compose exec raindrop-mcp sh

# Rebuild after changes
docker-compose up --build
```

### Docker Multi-Stage Build

The Dockerfile uses a multi-stage build for optimization:

1. **Builder stage**: Installs dependencies and compiles TypeScript
2. **Production stage**: Creates minimal image with only runtime dependencies

Benefits:
- Smaller final image size (~150MB vs ~400MB)
- Faster deployment and startup
- Improved security (no dev dependencies in production)
- Better layer caching

## Production Deployment

### With Custom Domain

Deploy to your own domain with full production setup:

1. **Set up DNS** - See [docs/DNS-HTTPS-SETUP.md](docs/DNS-HTTPS-SETUP.md) for provider-specific instructions
2. **Deploy to server** - Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for complete guide
3. **Configure SSL** - Automatic with Let's Encrypt (see docs)
4. **Security hardening** - Follow [SECURITY.md](SECURITY.md) for best practices
5. **Set up monitoring** - Logging and health checks included

**Quick Production Setup:**
```bash
# On your server
git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote
cp .env.example .env
chmod 600 .env
# Edit .env with your token
docker-compose up -d
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete production deployment guide including:
- Server provisioning
- Nginx reverse proxy setup
- SSL certificate configuration
- Security hardening
- Monitoring and backups

### Cloud Deployment

The Docker container can be easily deployed to:
- **AWS ECS/Fargate** - Elastic Container Service
- **Google Cloud Run** - Serverless containers
- **Azure Container Instances** - Quick container deployment
- **Kubernetes** - Any K8s cluster
- **DigitalOcean App Platform** - Simple container hosting
- **Fly.io** - Edge deployment

## Security

This project follows security best practices. See [SECURITY.md](SECURITY.md) for comprehensive security documentation.

### Quick Security Checklist

- ✅ Never commit your `config.json` or `.env` files with real API tokens
- ✅ Set secure file permissions: `chmod 600 .env`
- ✅ Keep your API token secure and rotate it regularly (every 90 days)
- ✅ Use environment variables in production
- ✅ Docker images run as non-root user (`nodejs`) for security
- ✅ Secrets are not included in Docker image layers
- ✅ Configuration validated with Zod schemas
- ✅ HTTPS enforced in production
- ✅ Security headers configured (see [SECURITY.md](SECURITY.md))
- ✅ Rate limiting enabled
- ✅ Regular security updates

**For detailed security setup, authentication, SSL/TLS configuration, and hardening, see [SECURITY.md](SECURITY.md).**

## API Reference

This server uses the Raindrop.io API v1. For more information:
- [Raindrop.io API Documentation](https://developer.raindrop.io/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)

## Troubleshooting

### Common Issues

**Server not starting:**
```bash
# Check logs
docker-compose logs raindrop-mcp

# Verify environment variables
docker-compose config
```

**API token errors:**
```bash
# Test your token directly
curl -H "Authorization: Bearer YOUR_TOKEN" https://api.raindrop.io/rest/v1/user
```

**Build failures:**
```bash
# Clean and rebuild
npm run build
# or
docker-compose build --no-cache
```

**Test failures:**
```bash
# Run tests with verbose output
npm test -- --reporter=verbose

# Run specific test file
npm test src/__tests__/core.test.ts
```

**DNS issues:**
See [docs/DNS-HTTPS-SETUP.md](docs/DNS-HTTPS-SETUP.md) for comprehensive DNS troubleshooting.

**Security issues:**
See [SECURITY.md](SECURITY.md) for security troubleshooting and incident response.

### Debug Mode

Enable detailed logging to troubleshoot issues:
```bash
# Docker
docker-compose up -e LOG_LEVEL=debug

# Node
LOG_LEVEL=debug npm start
```

## Performance Tips

1. **Use appropriate log levels** - `info` for production, `debug` for troubleshooting
2. **Adjust MAX_RESULTS** - Lower values for faster responses
3. **Resource limits** - Configure in docker-compose.yml based on your needs
4. **Docker optimization** - Multi-stage builds reduce image size
5. **Enable caching** - Collections and tags are cached by default for 5 minutes
6. **Rate limiting** - Adjust based on expected load

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Make your changes
4. Run tests: `npm test`
5. Test locally and with Docker: `docker-compose -f docker-compose.dev.yml up`
6. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
7. Push to the branch (`git push origin feature/AmazingFeature`)
8. Open a Pull Request

### Reporting Security Issues

**Do NOT** open public issues for security vulnerabilities. Email security@darshanpania.me instead. See [SECURITY.md](SECURITY.md) for details.

## Roadmap

- [x] Modular architecture with focused modules
- [x] Comprehensive unit tests (85 tests)
- [x] Input validation with Zod schemas
- [x] Custom error classes
- [x] Response caching with TTL
- [x] CI/CD pipeline (GitHub Actions)
- [ ] Add update and delete bookmark operations
- [ ] Collection creation and management
- [ ] Batch operations support
- [ ] Advanced filtering options
- [ ] Prometheus metrics and monitoring
- [ ] Response caching with Redis
- [ ] Enhanced rate limiting
- [ ] HTTP transport mode (in addition to stdio)
- [ ] Webhook support

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions:
- 📝 Open an issue on [GitHub](https://github.com/darshanpania/raindrop-mcp-remote/issues)
- 📖 Check the documentation:
  - [Quick Start](QUICK-START.md)
  - [Docker Guide](DOCKER.md)
  - [DNS & HTTPS Setup](docs/DNS-HTTPS-SETUP.md)
  - [Deployment Guide](docs/DEPLOYMENT.md)
  - [Security Guide](SECURITY.md)
- 🔗 Review the [Raindrop.io API documentation](https://developer.raindrop.io/)
- 📘 Check the [MCP protocol specification](https://modelcontextprotocol.io/)
- 💬 Join discussions in GitHub Discussions
- 🛡️ For security issues: security@darshanpania.me

## Changelog

### v1.0.0 (Current)
- ✨ Refactored into modular architecture (core, raindrop, server, index)
- 🧪 Added comprehensive unit tests (85 tests with Vitest)
- ✅ Input validation with Zod schemas
- 🐛 Custom error classes for better error handling
- 💾 Response caching with TTL for collections and tags
- 🐳 Docker support with multi-stage builds
- 📝 Comprehensive logging system with 5 levels
- 🔧 Environment-based configuration
- 🔐 Comprehensive security hardening
- 🛡️ Complete security documentation
- 📚 Complete documentation (Docker, DNS, Deployment, Security)
- 🛠️ Support for all major Raindrop.io operations
- 🌐 Production deployment guides
- 🔨 Makefile for convenience commands
- 🔒 SSL/TLS configuration guides
- 📊 CI/CD with GitHub Actions
- 🔄 Nginx reverse proxy configuration

## Acknowledgments

- Built with the [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- Powered by [Raindrop.io API](https://developer.raindrop.io/)
- Inspired by the need for better AI-bookmark integration workflows
- Security best practices from [OWASP](https://owasp.org/)
- Testing with [Vitest](https://vitest.dev/)

---

**Built with ❤️ for seamless bookmark management in AI workflows**
