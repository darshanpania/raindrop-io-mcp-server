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
- 🐳 Docker support for easy deployment

## Prerequisites

- Node.js 18 or higher (or Docker)
- A Raindrop.io account
- Raindrop.io API token (get it from https://app.raindrop.io/settings/integrations)

## Installation

### Option 1: Docker (Recommended)

The easiest way to get started is using Docker:

```bash
# Clone the repository
git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote

# Configure environment
cp .env.example .env
# Edit .env and add your RAINDROP_API_TOKEN

# Build and run with Docker Compose
docker-compose up -d
```

See [DOCKER.md](DOCKER.md) for complete Docker documentation.

### Option 2: Local Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/darshanpania/raindrop-mcp-remote.git
   cd raindrop-mcp-remote
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your API credentials:
   - Copy `config.json.template` to `config.json`
   - Add your Raindrop.io API token to `config.json`
   ```json
   {
     "raindropApiToken": "your-api-token-here"
   }
   ```

4. Build the project:
   ```bash
   npm run build
   ```

## Usage

### Running the Server

#### With Docker
```bash
docker-compose up -d
docker-compose logs -f raindrop-mcp
```

#### With Node.js
```bash
npm start
```

### Development Mode

```bash
npm run dev
```

### Using with Poke

#### Docker Setup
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

#### Local Setup
```json
{
  "mcpServers": {
    "raindrop": {
      "command": "node",
      "args": ["/path/to/raindrop-mcp-remote/build/index.js"],
      "env": {
        "RAINDROP_API_TOKEN": "your-api-token-here"
      }
    }
  }
}
```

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

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `RAINDROP_API_TOKEN` | Your Raindrop.io API token | - | ✅ Yes |
| `DEFAULT_COLLECTION` | Default collection ID for bookmarks | `-1` | ❌ No |
| `MAX_RESULTS` | Maximum search results | `50` | ❌ No |

### config.json (Alternative)

The `config.json` file supports the following options:

- `raindropApiToken` - Your Raindrop.io API token (required)
- `defaultCollection` - Default collection ID for new bookmarks (optional)
- `maxResults` - Maximum number of results to return (default: 50)

## Development

### Project Structure

```
raindrop-mcp-remote/
├── src/
│   └── index.ts             # Main MCP server implementation
├── config.json              # Configuration file (gitignored)
├── config.json.template     # Configuration template
├── .env.example             # Environment variables template
├── Dockerfile               # Docker image definition
├── docker-compose.yml       # Docker Compose configuration
├── package.json             # Project dependencies
├── tsconfig.json            # TypeScript configuration
├── DOCKER.md               # Docker documentation
└── README.md               # This file
```

### Building

```bash
npm run build
```

### Type Checking

```bash
npm run type-check
```

### Running Tests

```bash
# Coming soon
npm test
```

## Deployment

### Docker Production Deployment

For production deployment with Docker:

1. Set up environment variables securely
2. Configure resource limits in `docker-compose.yml`
3. Enable log rotation
4. Set up monitoring and health checks

See [DOCKER.md](DOCKER.md) for detailed production deployment instructions.

### Cloud Deployment

The Docker container can be deployed to:
- AWS ECS/Fargate
- Google Cloud Run
- Azure Container Instances
- Any Kubernetes cluster
- DigitalOcean App Platform

## API Reference

This server uses the Raindrop.io API v1. For more information:
- [Raindrop.io API Documentation](https://developer.raindrop.io/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)

## Security

- ⚠️ Never commit your `config.json` or `.env` file with real API tokens
- 🔑 Keep your API token secure and rotate it regularly
- 🌍 Use environment variables in production
- 🐳 Docker container runs as non-root user for security
- 🔒 Use Docker secrets for sensitive data in production

## Troubleshooting

### Common Issues

**API Token Error**
```bash
# Check if token is set
docker-compose exec raindrop-mcp env | grep RAINDROP
```

**Container Won't Start**
```bash
# View logs
docker-compose logs raindrop-mcp
```

**Connection Issues**
- Verify your Raindrop.io API token is valid
- Check network connectivity
- Ensure the container is running

See [DOCKER.md](DOCKER.md) for more troubleshooting tips.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Setup

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with Docker: `docker-compose up --build`
5. Submit a pull request

## Roadmap

- [ ] Add update and delete bookmark operations
- [ ] Collection creation and management
- [ ] Batch operations support
- [ ] Advanced filtering options
- [ ] Unit and integration tests
- [ ] CI/CD pipeline
- [ ] Prometheus metrics

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions:
- 📝 Open an issue on GitHub
- 📖 Check the [DOCKER.md](DOCKER.md) for Docker-specific help
- 🔗 Review the [Raindrop.io API documentation](https://developer.raindrop.io/)
- 📘 Check the [MCP protocol specification](https://modelcontextprotocol.io/)

## Acknowledgments

- Built with the [Model Context Protocol SDK](https://github.com/modelcontextprotocol)
- Powered by [Raindrop.io API](https://developer.raindrop.io/)
- Inspired by the need for better AI-bookmark integration

---

**Built with ❤️ for seamless bookmark management in AI workflows**
