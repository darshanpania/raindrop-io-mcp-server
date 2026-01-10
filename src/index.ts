#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios, { AxiosInstance } from 'axios';
import { readFileSync } from 'fs';
import { z } from 'zod';
import http from 'http';

// Configuration interface
interface Config {
  raindropApiToken: string;
  defaultCollection?: number;
  maxResults?: number;
  healthCheckPort?: number;
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

// Raindrop API types
interface RaindropBookmark {
  _id: number;
  title: string;
  link: string;
  excerpt?: string;
  note?: string;
  tags: string[];
  collection: {
    $id: number;
  };
  created: string;
  lastUpdate: string;
}

interface RaindropCollection {
  _id: number;
  title: string;
  count: number;
  parent?: { $id: number };
}

/**
 * Production logger with structured logging
 */
class Logger {
  private level: string;
  private levels = { debug: 0, info: 1, warn: 2, error: 3 };

  constructor(level: string = 'info') {
    this.level = level;
  }

  private log(level: string, message: string, meta?: any): void {
    if (this.levels[level as keyof typeof this.levels] >= this.levels[this.level as keyof typeof this.levels]) {
      const logEntry = {
        timestamp: new Date().toISOString(),
        level: level.toUpperCase(),
        message,
        ...meta,
      };
      
      const output = process.env.NODE_ENV === 'production' 
        ? JSON.stringify(logEntry)
        : `[${logEntry.timestamp}] ${logEntry.level}: ${message} ${meta ? JSON.stringify(meta) : ''}`;
      
      if (level === 'error') {
        console.error(output);
      } else {
        console.log(output);
      }
    }
  }

  debug(message: string, meta?: any): void {
    this.log('debug', message, meta);
  }

  info(message: string, meta?: any): void {
    this.log('info', message, meta);
  }

  warn(message: string, meta?: any): void {
    this.log('warn', message, meta);
  }

  error(message: string, error?: any): void {
    this.log('error', message, { error: error?.message, stack: error?.stack });
  }
}

/**
 * Health Check Server
 */
class HealthCheckServer {
  private server: http.Server | null = null;
  private logger: Logger;
  private isHealthy: boolean = false;
  private lastHealthCheck: Date | null = null;
  private raindropApiHealthy: boolean = false;

  constructor(private port: number, logger: Logger) {
    this.logger = logger;
  }

  setHealthy(healthy: boolean): void {
    this.isHealthy = healthy;
    this.lastHealthCheck = new Date();
  }

  setRaindropApiHealthy(healthy: boolean): void {
    this.raindropApiHealthy = healthy;
  }

  start(): void {
    this.server = http.createServer((req, res) => {
      // Health check endpoint
      if (req.url === '/health' || req.url === '/healthz') {
        const health = {
          status: this.isHealthy && this.raindropApiHealthy ? 'healthy' : 'unhealthy',
          timestamp: new Date().toISOString(),
          lastCheck: this.lastHealthCheck?.toISOString() || null,
          services: {
            mcpServer: this.isHealthy ? 'up' : 'down',
            raindropApi: this.raindropApiHealthy ? 'up' : 'down',
          },
          uptime: process.uptime(),
          memory: process.memoryUsage(),
        };

        res.writeHead(this.isHealthy && this.raindropApiHealthy ? 200 : 503, {
          'Content-Type': 'application/json',
        });
        res.end(JSON.stringify(health, null, 2));
        return;
      }

      // Readiness check endpoint
      if (req.url === '/ready') {
        const ready = this.isHealthy && this.raindropApiHealthy;
        res.writeHead(ready ? 200 : 503, {
          'Content-Type': 'application/json',
        });
        res.end(JSON.stringify({ ready }));
        return;
      }

      // Liveness check endpoint
      if (req.url === '/live') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ alive: true }));
        return;
      }

      // Metrics endpoint
      if (req.url === '/metrics') {
        const metrics = {
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          cpu: process.cpuUsage(),
        };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(metrics, null, 2));
        return;
      }

      // Default 404
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    });

    this.server.listen(this.port, () => {
      this.logger.info(`Health check server listening on port ${this.port}`);
    });
  }

  stop(): void {
    if (this.server) {
      this.server.close();
      this.logger.info('Health check server stopped');
    }
  }
}

/**
 * Raindrop.io MCP Server
 * 
 * Provides AI assistants with access to Raindrop.io bookmarks and collections
 * through the Model Context Protocol.
 */
class RaindropMCPServer {
  private server: Server;
  private axiosClient: AxiosInstance;
  private config: Config;
  private logger: Logger;
  private healthCheckServer: HealthCheckServer | null = null;

  constructor() {
    // Load configuration
    this.config = this.loadConfig();
    
    // Initialize logger
    this.logger = new Logger(this.config.logLevel || 'info');
    this.logger.info('Initializing Raindrop MCP Server', {
      version: '1.0.0',
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
    });

    // Initialize Axios client for Raindrop API
    this.axiosClient = axios.create({
      baseURL: 'https://api.raindrop.io/rest/v1',
      headers: {
        'Authorization': `Bearer ${this.config.raindropApiToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    // Add request/response interceptors for logging
    this.axiosClient.interceptors.request.use(
      (config) => {
        this.logger.debug('Raindrop API request', {
          method: config.method,
          url: config.url,
        });
        return config;
      },
      (error) => {
        this.logger.error('Raindrop API request error', error);
        return Promise.reject(error);
      }
    );

    this.axiosClient.interceptors.response.use(
      (response) => {
        this.logger.debug('Raindrop API response', {
          status: response.status,
          url: response.config.url,
        });
        if (this.healthCheckServer) {
          this.healthCheckServer.setRaindropApiHealthy(true);
        }
        return response;
      },
      (error) => {
        this.logger.error('Raindrop API response error', error);
        if (this.healthCheckServer) {
          this.healthCheckServer.setRaindropApiHealthy(false);
        }
        return Promise.reject(error);
      }
    );

    // Initialize MCP server
    this.server = new Server(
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

    this.setupHandlers();
    
    // Initialize health check server if port is configured
    if (this.config.healthCheckPort) {
      this.healthCheckServer = new HealthCheckServer(
        this.config.healthCheckPort,
        this.logger
      );
    }
  }

  /**
   * Load configuration from config.json or environment variables
   */
  private loadConfig(): Config {
    try {
      const configFile = readFileSync('config.json', 'utf-8');
      const config = JSON.parse(configFile);
      return {
        ...config,
        healthCheckPort: config.healthCheckPort || parseInt(process.env.HEALTH_CHECK_PORT || '3000'),
        logLevel: config.logLevel || (process.env.LOG_LEVEL as any) || 'info',
      };
    } catch (error) {
      // Fallback to environment variables
      const apiToken = process.env.RAINDROP_API_TOKEN;
      if (!apiToken) {
        throw new Error('Raindrop API token not found in config.json or RAINDROP_API_TOKEN env var');
      }
      return {
        raindropApiToken: apiToken,
        defaultCollection: process.env.DEFAULT_COLLECTION ? parseInt(process.env.DEFAULT_COLLECTION) : undefined,
        maxResults: process.env.MAX_RESULTS ? parseInt(process.env.MAX_RESULTS) : 50,
        healthCheckPort: parseInt(process.env.HEALTH_CHECK_PORT || '3000'),
        logLevel: (process.env.LOG_LEVEL as any) || 'info',
      };
    }
  }

  /**
   * Set up MCP protocol handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      this.logger.debug('Listing available tools');
      return {
        tools: this.getTools(),
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      this.logger.info('Tool call received', {
        tool: request.params.name,
        hasArgs: !!request.params.arguments,
      });
      
      try {
        const result = await this.handleToolCall(request.params.name, request.params.arguments);
        this.logger.info('Tool call completed', { tool: request.params.name });
        return result;
      } catch (error) {
        this.logger.error('Tool call failed', error);
        throw error;
      }
    });
  }

  /**
   * Define available tools for AI assistants
   */
  private getTools(): Tool[] {
    return [
      {
        name: 'search_bookmarks',
        description: 'Search through Raindrop.io bookmarks using keywords. Returns matching bookmarks with titles, URLs, tags, and notes.',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query to find bookmarks',
            },
            collectionId: {
              type: 'number',
              description: 'Optional: Filter by collection ID',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_collections',
        description: 'Get all Raindrop.io collections with their names, IDs, and bookmark counts.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'get_bookmark',
        description: 'Get detailed information about a specific bookmark by ID.',
        inputSchema: {
          type: 'object',
          properties: {
            bookmarkId: {
              type: 'number',
              description: 'The ID of the bookmark to retrieve',
            },
          },
          required: ['bookmarkId'],
        },
      },
      {
        name: 'create_bookmark',
        description: 'Create a new bookmark in Raindrop.io.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL to bookmark',
            },
            title: {
              type: 'string',
              description: 'Title for the bookmark',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Optional: Tags for the bookmark',
            },
            note: {
              type: 'string',
              description: 'Optional: Note or description for the bookmark',
            },
            collectionId: {
              type: 'number',
              description: 'Optional: Collection ID to save the bookmark to',
            },
          },
          required: ['url', 'title'],
        },
      },
      {
        name: 'get_tags',
        description: 'Get all tags used in your Raindrop.io bookmarks.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'filter_by_tag',
        description: 'Get all bookmarks with a specific tag.',
        inputSchema: {
          type: 'object',
          properties: {
            tag: {
              type: 'string',
              description: 'The tag to filter by',
            },
          },
          required: ['tag'],
        },
      },
    ];
  }

  /**
   * Handle tool execution
   */
  private async handleToolCall(toolName: string, args: any): Promise<any> {
    try {
      switch (toolName) {
        case 'search_bookmarks':
          return await this.searchBookmarks(args.query, args.collectionId);
        
        case 'get_collections':
          return await this.getCollections();
        
        case 'get_bookmark':
          return await this.getBookmark(args.bookmarkId);
        
        case 'create_bookmark':
          return await this.createBookmark(args);
        
        case 'get_tags':
          return await this.getTags();
        
        case 'filter_by_tag':
          return await this.filterByTag(args.tag);
        
        default:
          this.logger.warn('Unknown tool called', { tool: toolName });
          return {
            content: [
              {
                type: 'text',
                text: `Unknown tool: ${toolName}`,
              },
            ],
          };
      }
    } catch (error: any) {
      this.logger.error('Tool execution error', error);
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  /**
   * Search bookmarks in Raindrop.io
   */
  private async searchBookmarks(query: string, collectionId?: number): Promise<any> {
    const endpoint = collectionId 
      ? `/raindrops/${collectionId}` 
      : '/raindrops/0'; // 0 = all bookmarks
    
    const response = await this.axiosClient.get(endpoint, {
      params: {
        search: query,
        perpage: this.config.maxResults || 50,
      },
    });

    const bookmarks = response.data.items;
    const formatted = bookmarks.map((b: RaindropBookmark) => ({
      id: b._id,
      title: b.title,
      url: b.link,
      excerpt: b.excerpt,
      note: b.note,
      tags: b.tags,
      created: b.created,
    }));

    this.logger.debug('Bookmarks search completed', { count: formatted.length, query });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(formatted, null, 2),
        },
      ],
    };
  }

  /**
   * Get all collections
   */
  private async getCollections(): Promise<any> {
    const response = await this.axiosClient.get('/collections');
    const collections = response.data.items;
    
    const formatted = collections.map((c: RaindropCollection) => ({
      id: c._id,
      title: c.title,
      count: c.count,
    }));

    this.logger.debug('Collections retrieved', { count: formatted.length });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(formatted, null, 2),
        },
      ],
    };
  }

  /**
   * Get a specific bookmark
   */
  private async getBookmark(bookmarkId: number): Promise<any> {
    const response = await this.axiosClient.get(`/raindrop/${bookmarkId}`);
    const bookmark = response.data.item;

    this.logger.debug('Bookmark retrieved', { bookmarkId });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            id: bookmark._id,
            title: bookmark.title,
            url: bookmark.link,
            excerpt: bookmark.excerpt,
            note: bookmark.note,
            tags: bookmark.tags,
            created: bookmark.created,
            lastUpdate: bookmark.lastUpdate,
          }, null, 2),
        },
      ],
    };
  }

  /**
   * Create a new bookmark
   */
  private async createBookmark(args: any): Promise<any> {
    const collectionId = args.collectionId || this.config.defaultCollection || -1; // -1 = Unsorted
    
    const response = await this.axiosClient.post('/raindrop', {
      link: args.url,
      title: args.title,
      tags: args.tags || [],
      note: args.note || '',
      collection: { $id: collectionId },
    });

    const bookmark = response.data.item;

    this.logger.info('Bookmark created', {
      bookmarkId: bookmark._id,
      title: bookmark.title,
    });

    return {
      content: [
        {
          type: 'text',
          text: `Bookmark created successfully!\nID: ${bookmark._id}\nTitle: ${bookmark.title}\nURL: ${bookmark.link}`,
        },
      ],
    };
  }

  /**
   * Get all tags
   */
  private async getTags(): Promise<any> {
    const response = await this.axiosClient.get('/tags');
    const tags = response.data.items;

    this.logger.debug('Tags retrieved', { count: tags.length });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(tags, null, 2),
        },
      ],
    };
  }

  /**
   * Filter bookmarks by tag
   */
  private async filterByTag(tag: string): Promise<any> {
    const response = await this.axiosClient.get('/raindrops/0', {
      params: {
        tag: tag,
        perpage: this.config.maxResults || 50,
      },
    });

    const bookmarks = response.data.items;
    const formatted = bookmarks.map((b: RaindropBookmark) => ({
      id: b._id,
      title: b.title,
      url: b.link,
      tags: b.tags,
    }));

    this.logger.debug('Bookmarks filtered by tag', { tag, count: formatted.length });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(formatted, null, 2),
        },
      ],
    };
  }

  /**
   * Perform initial health check
   */
  private async performHealthCheck(): Promise<void> {
    try {
      this.logger.info('Performing initial health check...');
      await this.axiosClient.get('/user');
      this.logger.info('Health check passed - Raindrop API is accessible');
      if (this.healthCheckServer) {
        this.healthCheckServer.setHealthy(true);
        this.healthCheckServer.setRaindropApiHealthy(true);
      }
    } catch (error) {
      this.logger.error('Health check failed - Raindrop API is not accessible', error);
      if (this.healthCheckServer) {
        this.healthCheckServer.setHealthy(false);
        this.healthCheckServer.setRaindropApiHealthy(false);
      }
    }
  }

  /**
   * Start the MCP server
   */
  async run(): Promise<void> {
    try {
      // Start health check server if configured
      if (this.healthCheckServer) {
        this.healthCheckServer.start();
      }

      // Perform initial health check
      await this.performHealthCheck();

      // Start MCP server
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      
      this.logger.info('Raindrop MCP Server started successfully', {
        healthCheckPort: this.config.healthCheckPort,
      });
      
      // Handle graceful shutdown
      process.on('SIGTERM', () => this.shutdown());
      process.on('SIGINT', () => this.shutdown());
    } catch (error) {
      this.logger.error('Failed to start MCP server', error);
      throw error;
    }
  }

  /**
   * Graceful shutdown
   */
  private async shutdown(): Promise<void> {
    this.logger.info('Shutting down gracefully...');
    
    if (this.healthCheckServer) {
      this.healthCheckServer.stop();
    }
    
    this.logger.info('Shutdown complete');
    process.exit(0);
  }
}

// Start the server
const server = new RaindropMCPServer();
server.run().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});