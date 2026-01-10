# Multi-stage Dockerfile for Raindrop MCP Server
# Stage 1: Builder - Build TypeScript code
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files for better caching
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm ci

# Copy source code and configuration files
COPY tsconfig.json ./
COPY src ./src

# Build TypeScript code
RUN npm run build

# Remove dev dependencies
RUN npm prune --production

# Stage 2: Production - Minimal runtime image
FROM node:18-alpine AS production

# Set working directory
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy only production dependencies from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy built application
COPY --from=builder --chown=nodejs:nodejs /app/build ./build

# Copy package.json for metadata
COPY --chown=nodejs:nodejs package.json ./

# Copy config template (optional, can be overridden by volume)
COPY --chown=nodejs:nodejs config.json.template ./

# Switch to non-root user
USER nodejs

# Set NODE_ENV to production
ENV NODE_ENV=production

# Health check (basic node check since MCP uses stdio)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "process.exit(0)" || exit 1

# Default command - run the MCP server
CMD ["node", "build/index.js"]

# Labels for metadata
LABEL maintainer="Darshan Pania"
LABEL description="MCP server for Raindrop.io integration"
LABEL version="1.0.0"
