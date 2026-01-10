# Docker Guide

This guide covers local Docker development for the Raindrop MCP Server.

> **Note**: For production deployment, use [Railway](https://railway.app). See [QUICK-START.md](QUICK-START.md).

## Prerequisites

- Docker Engine 20.10+ installed
- Docker Compose v2.0+ installed
- A Raindrop.io API token (get it from https://app.raindrop.io/settings/integrations)

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/darshanpania/raindrop-mcp-remote.git
cd raindrop-mcp-remote
```

### 2. Configure Environment Variables

Copy the example environment file and edit it with your credentials:

```bash
cp .env.example .env
```

Edit `.env` and add your Raindrop.io API token:

```env
RAINDROP_API_TOKEN=your-actual-api-token-here
DEFAULT_COLLECTION=-1
MAX_RESULTS=50
```

### 3. Build and Run with Docker Compose

```bash
# Development mode with hot-reload
docker-compose -f docker-compose.dev.yml up

# Or build and run production image locally
docker-compose up -d

# View logs
docker-compose logs -f raindrop-mcp
```

## Docker Commands

### Building the Image

#### Using Docker Compose (Recommended)
```bash
docker-compose build
```

#### Using Docker directly
```bash
docker build -t raindrop-mcp-remote:latest .
```

### Running the Container

#### Using Docker Compose
```bash
# Start in detached mode
docker-compose up -d

# Start with logs visible
docker-compose up

# Stop the server
docker-compose down
```

#### Using Docker directly
```bash
docker run -d \
  --name raindrop-mcp-server \
  -e RAINDROP_API_TOKEN=your-token-here \
  -e DEFAULT_COLLECTION=-1 \
  raindrop-mcp-remote:latest
```

### Container Management

```bash
# View logs
docker-compose logs -f raindrop-mcp

# Restart the container
docker-compose restart

# Stop the container
docker-compose stop

# Remove the container
docker-compose down

# Rebuild and restart
docker-compose up -d --build
```

## Configuration Options

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `RAINDROP_API_TOKEN` | Your Raindrop.io API token | - | ✅ Yes |
| `DEFAULT_COLLECTION` | Default collection ID for bookmarks | `-1` | ❌ No |
| `MAX_RESULTS` | Maximum search results to return | `50` | ❌ No |
| `NODE_ENV` | Node environment | `production` | ❌ No |

### Using config.json Instead of Environment Variables

If you prefer file-based configuration, uncomment the volumes section in `docker-compose.yml`:

```yaml
volumes:
  - ./config.json:/app/config.json:ro
```

Then create a `config.json` file:

```json
{
  "raindropApiToken": "your-token-here",
  "defaultCollection": -1,
  "maxResults": 50
}
```

## Production Deployment

### Resource Limits

The default `docker-compose.yml` includes sensible resource limits:

- CPU: 0.5 cores max, 0.25 cores reserved
- Memory: 512MB max, 256MB reserved

Adjust these in `docker-compose.yml` based on your needs:

```yaml
deploy:
  resources:
    limits:
      cpus: '1.0'
      memory: 1G
    reservations:
      cpus: '0.5'
      memory: 512M
```

### Health Checks

The Dockerfile includes a basic health check. For production, you might want to enhance this:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "process.exit(0)" || exit 1
```

### Logging

Logs are configured with rotation to prevent disk space issues:

```yaml
logging:
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"
```

View logs with:
```bash
docker-compose logs -f raindrop-mcp
```

## Multi-Stage Build Optimization

The Dockerfile uses a multi-stage build for optimal image size:

1. **Builder Stage**: Installs all dependencies and compiles TypeScript
2. **Production Stage**: Creates minimal runtime image with only production dependencies

This results in a much smaller final image (~150MB vs ~400MB).

## Integrating with Poke

When using the Docker container with Poke, configure your MCP settings:

### Option 1: Docker Exec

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

### Option 2: Direct Node (if container exports volume)

```json
{
  "mcpServers": {
    "raindrop": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "-e",
        "RAINDROP_API_TOKEN=your-token",
        "raindrop-mcp-remote:latest"
      ]
    }
  }
}
```

## Troubleshooting

### Container Won't Start

Check logs for errors:
```bash
docker-compose logs raindrop-mcp
```

### API Token Issues

Verify your token is set correctly:
```bash
docker-compose exec raindrop-mcp env | grep RAINDROP
```

### Permission Errors

The container runs as non-root user (nodejs). If you mount volumes, ensure proper permissions:
```bash
chown -R 1001:1001 /path/to/mounted/directory
```

### Out of Memory

Increase memory limits in `docker-compose.yml`:
```yaml
deploy:
  resources:
    limits:
      memory: 1G
```

### Rebuilding After Code Changes

```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Development with Docker

For development, you can mount the source code:

```yaml
services:
  raindrop-mcp:
    build:
      context: .
      target: builder  # Use builder stage
    volumes:
      - ./src:/app/src:ro
      - ./build:/app/build
    command: npm run dev
```

## Security Best Practices

1. **Never commit `.env` or `config.json`** with real credentials
2. **Use Docker secrets** in production environments
3. **Regularly update the base image**: `docker-compose pull && docker-compose up -d`
4. **Scan for vulnerabilities**: `docker scan raindrop-mcp-remote:latest`
5. **Run as non-root**: The Dockerfile already configures this
6. **Use read-only file system** where possible

## Clean Up

Remove all containers, images, and volumes:

```bash
# Stop and remove containers
docker-compose down

# Remove the image
docker rmi raindrop-mcp-remote:latest

# Remove all unused Docker resources
docker system prune -a
```

## Advanced Configuration

### Custom Network

To connect with other services:

```yaml
networks:
  mcp-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.25.0.0/16
```

### Multiple Instances

Run multiple instances with different configurations:

```bash
# Copy and modify docker-compose.yml
cp docker-compose.yml docker-compose.prod.yml

# Run specific compose file
docker-compose -f docker-compose.prod.yml up -d
```

## Support

For issues related to:
- **Docker setup**: Check this guide and Docker logs
- **MCP integration**: See main README.md
- **Raindrop.io API**: Check [Raindrop API docs](https://developer.raindrop.io/)

---

**Built with ❤️ for containerized AI workflows**
