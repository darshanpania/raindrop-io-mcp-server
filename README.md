# Raindrop.io MCP Server for Poke

A Model Context Protocol (MCP) server that integrates with Raindrop.io, providing seamless access to your bookmarks and collections for AI assistants like Poke.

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
- 📝 Comprehensive logging with multiple levels
- 🐳 Docker support with multi-stage builds
- 🔧 Environment-based configuration
- ✅ Zod schema validation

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
   docker-compose --profile dev up raindrop-mcp-dev
   ```

5. View logs:
   ```bash
   docker-compose logs -f raindrop-mcp
   ```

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
   # Edit config.json with your API token
   ```
   
   **Method B: Using environment variables**
   ```bash
   cp .env.example .env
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
- `DEFAULT_COLLECTION` - Default collection ID for new bookmarks - default: `-1` (Unsorted)
- `MAX_RESULTS` - Maximum results per request - default: `50`
- `REQUEST_TIMEOUT` - API request timeout in ms - default: `30000`
- `LOG_JSON` - Use JSON log format - default: `false`
- `LOG_TIMESTAMPS` - Include timestamps in logs - default: `true`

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
│   └── index.ts              # Main MCP server implementation
├── build/                    # Compiled JavaScript (gitignored)
├── logs/                     # Log files (gitignored)
├── .env                      # Environment variables (gitignored)
├── .env.example              # Environment template
├── config.json               # Configuration file (gitignored)
├── config.json.template      # Configuration template
├── Dockerfile                # Multi-stage Docker build
├── docker-compose.yml        # Docker Compose configuration
├── .dockerignore             # Docker build exclusions
├── package.json              # Project dependencies
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

### Building

```bash
# Build TypeScript
npm run build

# Type checking only
npm run type-check

# Development mode with watch
npm run dev
```

### Docker Development

```bash
# Build Docker image
docker build -t raindrop-mcp-remote .

# Run development container with hot-reload
docker-compose --profile dev up raindrop-mcp-dev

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
- Smaller final image size (~200MB vs ~1GB)
- Faster deployment and startup
- Improved security (no dev dependencies in production)
- Better layer caching

## API Reference

This server uses the Raindrop.io API v1. For more information:
- [Raindrop.io API Documentation](https://developer.raindrop.io/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)

## Security

- ✅ Never commit your `config.json` or `.env` files with real API tokens
- ✅ Keep your API token secure and rotate it regularly
- ✅ Use environment variables in production
- ✅ Docker images run as non-root user (`nodejs`) for security
- ✅ Secrets are not included in Docker image layers
- ✅ Configuration validated with Zod schemas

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
5. **Caching** - Consider implementing Redis caching for frequent queries (future enhancement)

## Deployment

### Docker Production Deployment

For production deployment:

1. Set environment variables securely (use Docker secrets or encrypted env files)
2. Configure resource limits in `docker-compose.yml`
3. Enable log rotation
4. Set up monitoring and health checks
5. Use reverse proxy (nginx/traefik) if exposing HTTP endpoints

### Cloud Deployment

The Docker container can be easily deployed to:
- **AWS ECS/Fargate** - Elastic Container Service
- **Google Cloud Run** - Serverless containers
- **Azure Container Instances** - Quick container deployment
- **Kubernetes** - Any K8s cluster
- **DigitalOcean App Platform** - Simple container hosting
- **Fly.io** - Edge deployment

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Make your changes
4. Test locally and with Docker: `docker-compose --profile dev up`
5. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
6. Push to the branch (`git push origin feature/AmazingFeature`)
7. Open a Pull Request

## Roadmap

- [ ] Add update and delete bookmark operations
- [ ] Collection creation and management
- [ ] Batch operations support
- [ ] Advanced filtering options
- [ ] Unit and integration tests
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Prometheus metrics and monitoring
- [ ] Response caching with Redis
- [ ] Rate limiting
- [ ] HTTP transport mode (in addition to stdio)

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions:
- 📝 Open an issue on [GitHub](https://github.com/darshanpania/raindrop-mcp-remote/issues)
- 📖 Check the [Raindrop.io API documentation](https://developer.raindrop.io/)
- 📘 Review the [MCP protocol specification](https://modelcontextprotocol.io/)
- 💬 Join discussions in GitHub Discussions

## Changelog

### v1.0.0 (Current)
- ✨ Initial release with complete MCP implementation
- 🐳 Docker support with multi-stage builds
- 📝 Comprehensive logging system with 5 levels
- 🔧 Environment-based configuration
- ✅ Zod schema validation
- 🔐 Security hardening (non-root user)
- 📚 Complete documentation
- 🛠️ Support for all major Raindrop.io operations

## Acknowledgments

- Built with the [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- Powered by [Raindrop.io API](https://developer.raindrop.io/)
- Inspired by the need for better AI-bookmark integration workflows

---

**Built with ❤️ for seamless bookmark management in AI workflows**
