#!/usr/bin/env node

import http from 'http';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { Logger, createConfigWithToken } from './core.js';
import { RaindropClient } from './raindrop.js';
import { getToolDefinitions } from './server.js';

const logger = new Logger();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Store active transports for cleanup
const activeTransports = new Map<string, SSEServerTransport>();
const streamableTransports = new Map<string, StreamableHTTPServerTransport>();

/**
 * Create and configure the MCP server instance with user-provided token
 */
function createMCPServer(raindropToken: string): { server: Server; raindropClient: RaindropClient } {
  const config = createConfigWithToken(raindropToken);
  const raindropClient = new RaindropClient(config, logger);

  const server = new Server(
    {
      name: 'raindrop-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // List available tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    logger.debug('Handling list_tools request');
    return {
      tools: getToolDefinitions(),
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    logger.info('Tool call received', {
      tool: request.params.name,
      hasArgs: !!request.params.arguments,
    });
    const startTime = Date.now();

    try {
      const result = await handleToolCall(raindropClient, request.params.name, request.params.arguments);
      const duration = Date.now() - startTime;
      logger.info('Tool call completed', {
        tool: request.params.name,
        duration: `${duration}ms`,
      });
      return result;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      logger.error('Tool call failed', {
        tool: request.params.name,
        duration: `${duration}ms`,
        error: error.message,
      });
      throw error;
    }
  });

  return { server, raindropClient };
}

/**
 * Handle tool execution
 */
async function handleToolCall(raindropClient: RaindropClient, toolName: string, args: any): Promise<any> {
  logger.debug('Executing tool', { toolName, args });

  try {
    switch (toolName) {
      case 'search_bookmarks':
        return await raindropClient.searchBookmarks(args);
      case 'get_collections':
        return await raindropClient.getCollections();
      case 'get_bookmark':
        return await raindropClient.getBookmark(args);
      case 'create_bookmark':
        return await raindropClient.createBookmark(args);
      case 'get_tags':
        return await raindropClient.getTags();
      case 'filter_by_tag':
        return await raindropClient.filterByTag(args);
      default:
        return {
          content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
        };
    }
  } catch (error: any) {
    logger.error('Tool execution error', {
      toolName,
      error: error.message,
    });
    return {
      content: [{ type: 'text', text: error.message }],
      isError: true,
    };
  }
}

/**
 * Create HTTP server with SSE transport for MCP
 */
const httpServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  
  // CORS headers for browser clients
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check endpoint
  if (url.pathname === '/health' || url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      service: 'raindrop-mcp-server',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    }));
    return;
  }

  // Ready check endpoint
  if (url.pathname === '/ready') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ready' }));
    return;
  }

  // Streamable HTTP endpoint (new MCP transport - 2025+)
  if (url.pathname === '/mcp') {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Authorization required',
        message: 'Please provide your Raindrop.io API token in the Authorization header as: Bearer <your-token>',
      }));
      return;
    }
    
    const raindropToken = authHeader.substring(7).trim();
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    
    logger.info('MCP endpoint request', { 
      method: req.method, 
      hasSession: !!sessionId,
      tokenLength: raindropToken.length,
      tokenPreview: raindropToken.substring(0, 20) + '...',
    });

    // Handle existing session
    if (sessionId && streamableTransports.has(sessionId)) {
      const transport = streamableTransports.get(sessionId)!;
      try {
        await transport.handleRequest(req, res);
      } catch (error: any) {
        logger.error('Error handling MCP request', { error: error.message, sessionId });
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      }
      return;
    }

    // New session - only accept POST for initialization
    if (req.method === 'POST') {
      const newSessionId = Date.now().toString();
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => newSessionId,
        onsessioninitialized: (id: string) => {
          logger.info('Streamable HTTP session initialized', { sessionId: id });
          streamableTransports.set(id, transport);
        },
      });

      transport.onclose = () => {
        logger.info('Streamable HTTP session closed', { sessionId: newSessionId });
        streamableTransports.delete(newSessionId);
      };

      const { server } = createMCPServer(raindropToken);
      await server.connect(transport);
      await transport.handleRequest(req, res);
      return;
    }

    // GET without session = client trying old protocol, return method not allowed
    if (req.method === 'GET' && !sessionId) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Session required',
        message: 'Use POST to initialize a session first, or use /sse for SSE transport',
      }));
      return;
    }

    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // SSE endpoint for MCP connections (legacy transport - 2024)
  if (url.pathname === '/sse') {
    // Extract Bearer token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Authorization required',
        message: 'Please provide your Raindrop.io API token in the Authorization header as: Bearer <your-token>',
      }));
      return;
    }
    
    const raindropToken = authHeader.substring(7).trim(); // Remove 'Bearer ' prefix
    logger.info('New SSE connection request', { hasToken: true });
    
    const { server } = createMCPServer(raindropToken);
    const sessionId = Date.now().toString();
    const transport = new SSEServerTransport(`/messages?sessionId=${sessionId}`, res);
    
    activeTransports.set(sessionId, transport);
    
    res.on('close', () => {
      logger.info('SSE connection closed', { sessionId });
      activeTransports.delete(sessionId);
    });

    try {
      logger.info('Starting MCP server connection', { sessionId, messagesEndpoint: `/messages?sessionId=${sessionId}` });
      await server.connect(transport);
      logger.info('MCP server connected via SSE', { sessionId });
    } catch (error: any) {
      logger.error('Failed to connect MCP server', { error: error.message });
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to establish SSE connection' }));
      }
    }
    return;
  }

  // Messages endpoint for client-to-server communication
  if (url.pathname === '/messages') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const sessionId = url.searchParams.get('sessionId');
    logger.debug('Message received', { sessionId, hasSession: !!sessionId });
    
    if (!sessionId) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'sessionId query parameter required' }));
      return;
    }

    const transport = activeTransports.get(sessionId);
    if (!transport) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'No active session found for this sessionId' }));
      return;
    }

    try {
      await transport.handlePostMessage(req, res);
    } catch (error: any) {
      logger.error('Error handling message', { error: error.message, sessionId });
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal server error' }));
      }
    }
    return;
  }

  // 404 for unknown routes
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

// Start the server
httpServer.listen(PORT, '0.0.0.0', () => {
  logger.info(`Raindrop MCP HTTP Server running on port ${PORT}`, {
    nodeEnv: process.env.NODE_ENV || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
    endpoints: {
      health: `http://0.0.0.0:${PORT}/health`,
      mcp: `http://0.0.0.0:${PORT}/mcp`,
      sse: `http://0.0.0.0:${PORT}/sse`,
      messages: `http://0.0.0.0:${PORT}/messages`,
    },
  });
});
