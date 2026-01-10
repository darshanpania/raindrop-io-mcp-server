# Raindrop MCP Server - Production Deployment

## Quick Start

This is the production deployment guide for the Raindrop MCP Server running at `raindrop.darshanpania.me`.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Internet                         │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ HTTPS (443)
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Nginx (Reverse Proxy + SSL)                │
│  - SSL Termination                                      │
│  - Request Routing                                       │
│  - Health Check Endpoints                               │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ HTTP (3000)
                     ▼
┌─────────────────────────────────────────────────────────┐
│            Raindrop MCP Server (Node.js)                │
│  - MCP Protocol Handler                                 │
│  - Raindrop.io API Integration                          │
│  - Health Check Server                                  │
│  - Structured Logging                                   │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ HTTPS API
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Raindrop.io API Service                    │
└─────────────────────────────────────────────────────────┘
```

## Deployment Infrastructure

### Containers

- **raindrop-mcp**: Main application server
- **nginx**: Reverse proxy and SSL termination

### Networking

- External Port 80 (HTTP) → Redirects to HTTPS
- External Port 443 (HTTPS) → Nginx
- Internal Port 3000 → MCP Server Health Checks

### Storage

- `/opt/raindrop-mcp/current`: Current deployment
- `/opt/raindrop-mcp/backup_*`: Deployment backups
- `/opt/raindrop-mcp/current/nginx/ssl`: SSL certificates
- `/opt/raindrop-mcp/current/nginx/logs`: Nginx logs

## Prerequisites Checklist

### Before Deployment

- [ ] Server with Ubuntu 20.04+ LTS
- [ ] 1GB+ RAM, 10GB+ disk space
- [ ] Docker and Docker Compose installed
- [ ] SSH access configured
- [ ] Raindrop.io API token obtained
- [ ] DNS A record configured
- [ ] SSL certificate obtained (Let's Encrypt)
- [ ] Firewall configured (ports 22, 80, 443, 3000)

## Deployment Steps

### 1. Initial Server Setup

```bash
# Run server setup script
scp scripts/setup-server.sh your-user@raindrop.darshanpania.me:/tmp/
ssh your-user@raindrop.darshanpania.me
sudo bash /tmp/setup-server.sh
```

### 2. Configure DNS

Add A record:
```
Type:  A
Name:  raindrop
Value: YOUR_SERVER_IP
TTL:   3600
```

Verify:
```bash
dig raindrop.darshanpania.me
```

### 3. Setup SSL

```bash
scp scripts/setup-ssl.sh your-user@raindrop.darshanpania.me:/tmp/
ssh your-user@raindrop.darshanpania.me
sudo bash /tmp/setup-ssl.sh raindrop.darshanpania.me admin@darshanpania.me
```

### 4. Deploy Application

```bash
# Configure environment
cp .env.example .env
vim .env  # Edit with your values

# Deploy
chmod +x scripts/*.sh
./scripts/deploy.sh production
```

### 5. Verify Deployment

```bash
# Test endpoints
./scripts/test-deployment.sh https://raindrop.darshanpania.me

# Check health
curl https://raindrop.darshanpania.me/health | jq
```

## Environment Configuration

### Required Variables

```bash
# .env file
RAINDROP_API_TOKEN=your-raindrop-api-token
SERVER_HOST=raindrop.darshanpania.me
SERVER_USER=your-ssh-user
DEPLOY_PATH=/opt/raindrop-mcp
```

### Optional Variables

```bash
DEFAULT_COLLECTION=-1
MAX_RESULTS=50
LOG_LEVEL=info
HEALTH_CHECK_PORT=3000
```

## Available Endpoints

### Production Endpoints

```
https://raindrop.darshanpania.me/
├── /                   # Service info
├── /mcp                # MCP protocol endpoint
├── /health             # Health check (detailed)
├── /ready              # Readiness check
├── /live               # Liveness check
└── /metrics            # Metrics endpoint
```

### Health Check Response

```json
{
  "status": "healthy",
  "timestamp": "2024-01-10T10:30:00.000Z",
  "lastCheck": "2024-01-10T10:30:00.000Z",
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

## Monitoring & Maintenance

### Health Monitoring

```bash
# Check service status
curl https://raindrop.darshanpania.me/health | jq

# View logs
./scripts/logs.sh

# Check container status
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose ps'
```

### Log Files

```bash
# Application logs (JSON structured)
docker-compose logs raindrop-mcp

# Nginx access logs
tail -f nginx/logs/raindrop-mcp-access.log

# Nginx error logs
tail -f nginx/logs/raindrop-mcp-error.log
```

### Common Operations

```bash
# Restart services
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose restart'

# Update deployment
./scripts/deploy.sh production

# Rollback
./scripts/rollback.sh

# View real-time metrics
curl https://raindrop.darshanpania.me/metrics | jq
```

## CI/CD with GitHub Actions

### Automated Deployment

Push to `main` branch triggers automatic deployment:

```bash
git add .
git commit -m "Update application"
git push origin main
```

### Required GitHub Secrets

```
SSH_PRIVATE_KEY         # SSH key for server access
SERVER_HOST             # raindrop.darshanpania.me
SERVER_USER             # SSH username
DEPLOY_PATH             # /opt/raindrop-mcp
RAINDROP_API_TOKEN      # Raindrop.io API token
DEFAULT_COLLECTION      # Optional
MAX_RESULTS             # Optional
```

### Workflow Status

Monitor at: `https://github.com/darshanpania/raindrop-mcp-remote/actions`

## Troubleshooting

### Service Not Responding

```bash
# Check container status
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose ps'

# View logs
./scripts/logs.sh raindrop-mcp

# Restart service
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose restart raindrop-mcp'
```

### SSL Certificate Issues

```bash
# Check certificate
ssh your-user@raindrop.darshanpania.me 'sudo certbot certificates'

# Renew certificate
ssh your-user@raindrop.darshanpania.me 'sudo /opt/raindrop-mcp/renew-cert.sh'

# Test SSL
curl -vI https://raindrop.darshanpania.me
```

### Health Check Failing

```bash
# Check Raindrop API connection
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://api.raindrop.io/rest/v1/user

# Check environment variables
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && cat .env'

# Restart application
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp/current && docker-compose restart raindrop-mcp'
```

## Security

### Best Practices Implemented

✅ Non-root user in Docker container
✅ SSL/TLS encryption (Let's Encrypt)
✅ Security headers (X-Frame-Options, CSP, etc.)
✅ Firewall configured (UFW)
✅ Regular security updates via Dependabot
✅ Secrets management via environment variables
✅ Automated vulnerability scanning (Trivy)
✅ Container image scanning in CI/CD

### Security Checklist

- [ ] API tokens rotated regularly
- [ ] SSL certificate auto-renewal working
- [ ] Firewall rules reviewed
- [ ] Security updates applied
- [ ] Access logs monitored
- [ ] Backups verified

## Performance

### Resource Usage

- **CPU**: < 5% average
- **Memory**: ~50-100MB
- **Disk**: ~200MB
- **Network**: Minimal (API calls only)

### Optimization

- Nginx caching configured
- Gzip compression enabled
- Keep-alive connections
- HTTP/2 support
- Efficient Docker layering

## Backup & Recovery

### Automatic Backups

Each deployment automatically creates a backup:
```
/opt/raindrop-mcp/backup_YYYYMMDD_HHMMSS/
```

### Manual Backup

```bash
ssh your-user@raindrop.darshanpania.me \
  'cd /opt/raindrop-mcp && \
   tar -czf backup_manual_$(date +%Y%m%d_%H%M%S).tar.gz current/'
```

### Rollback

```bash
./scripts/rollback.sh
```

### Disaster Recovery

1. Restore from backup
2. Reconfigure environment variables
3. Redeploy using deployment script
4. Verify health checks

## Scaling Considerations

### Vertical Scaling

- Increase server resources (CPU, RAM)
- Adjust Docker resource limits
- Optimize Node.js memory settings

### Horizontal Scaling

- Add load balancer
- Deploy multiple MCP server instances
- Use shared session storage if needed
- Distribute using DNS round-robin

## Support & Contacts

- **Repository**: https://github.com/darshanpania/raindrop-mcp-remote
- **Issues**: https://github.com/darshanpania/raindrop-mcp-remote/issues
- **Email**: admin@darshanpania.me
- **Documentation**: `/docs` directory

## License

MIT License - See LICENSE file for details

---

**Last Updated**: January 2024
**Version**: 1.0.0
**Maintained By**: Darshan Pania