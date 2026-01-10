#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios, { AxiosInstance } from 'axios';
import { readFileSync, existsSync } from 'fs';
import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Logger configuration
enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
  TRACE = 4,
}

class Logger {
  private level: LogLevel;
  private useJson: boolean;
  private useTimestamps: boolean;

  constructor() {
    const levelStr = (process.env.LOG_LEVEL || 'info').toLowerCase();
    this.level = this.parseLogLevel(levelStr);
    this.useJson = process.env.LOG_JSON === 'true';
    this.useTimestamps = process.env.LOG_TIMESTAMPS !== 'false';
  }

  private parseLogLevel(level: string): LogLevel {
    switch (level) {
      case 'error': return LogLevel.ERROR;
      case 'warn': return LogLevel.WARN;
      case 'info': return LogLevel.INFO;
      case 'debug': return LogLevel.DEBUG;
      case 'trace': return LogLevel.TRACE;
      default: return LogLevel.INFO;
    }
  }

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = this.useTimestamps ? new Date().toISOString() : null;
    
    if (this.useJson) {
      return JSON.stringify({
        timestamp,
        level,
        message,
        ...(meta && { meta }),
      });
    }
    
    const parts = [
      timestamp && `[${timestamp}]`,
      `[${level.toUpperCase()}]`,
      message,
      meta && JSON.stringify(meta),
    ].filter(Boolean);
    
    return parts.join(' ');
  }

  error(message: string, meta?: any): void {
    if (this.level >= LogLevel.ERROR) {
      console.error(this.formatMessage('error', message, meta));
    }
  }

  warn(message: string, meta?: any): void {
    if (this.level >= LogLevel.WARN) {
      console.error(this.formatMessage('warn', message, meta));
    }
  }

  info(message: string, meta?: any): void {
    if (this.level >= LogLevel.INFO) {
      console.error(this.formatMessage('info', message, meta));
    }
  }

  debug(message: string, meta?: any): void {
    if (this.level >= LogLevel.DEBUG) {
      console.error(this.formatMessage('debug', message, meta));
    }
  }

  trace(message: string, meta?: any): void {
    if (this.level >= LogLevel.TRACE) {
      console.error(this.formatMessage('trace', message, meta));
    }
  }
}

// Configuration schema validation with Zod
const ConfigSchema = z.object({
  raindropApiToken: z.string().min(1, 'Raindrop API token is required'),
  defaultCollection: z.number().optional().default(-1),
  maxResults: z.number().min(1).max(100).optional().default(50),
  requestTimeout: z.number().optional().default(30000),
});

// Configuration interface
type Config = z.infer<typeof ConfigSchema>;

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

  constructor() {
    this.logger = new Logger();
    this.logger.info('Initializing Raindrop MCP Server...');

    // Load configuration
    try {
      this.config = this.loadConfig();
      this.logger.debug('Configuration loaded successfully');
    } catch (error: any) {
      this.logger.error('Failed to load configuration', { error: error.message });
      throw error;
    }

    // Initialize Axios client for Raindrop API
    this.axiosClient = axios.create({
      baseURL: 'https://api.raindrop.io/rest/v1',
      headers: {
        'Authorization': `Bearer ${this.config.raindropApiToken}`,
        'Content-Type': 'application/json',
      },
      timeout: this.config.requestTimeout,
    });

    // Add request interceptor for logging
    this.axiosClient.interceptors.request.use(
      (config) => {
        this.logger.trace('API Request', {
          method: config.method,
          url: config.url,
          params: config.params,
        });
        return config;
      },
      (error) => {
        this.logger.error('API Request Error', { error: error.message });
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.axiosClient.interceptors.response.use(
      (response) => {
        this.logger.trace('API Response', {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error) => {
        this.logger.error('API Response Error', {
          status: error.response?.status,
          message: error.message,
          url: error.config?.url,
        });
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
    this.logger.info('Raindrop MCP Server initialized successfully');
  }

  /**
   * Load configuration from config.json or environment variables
   */
  private loadConfig(): Config {
    let rawConfig: any = {};

    // Try loading from config.json first
    if (existsSync('config.json')) {
      try {
        const configFile = readFileSync('config.json', 'utf-8');
        rawConfig = JSON.parse(configFile);
        this.logger.debug('Loaded configuration from config.json');
      } catch (error: any) {
        this.logger.warn('Failed to load config.json, falling back to environment variables', {
          error: error.message,
        });
      }
    }

    // Override with environment variables (environment variables take precedence)
    const envConfig = {
      raindropApiToken: process.env.RAINDROP_API_TOKEN || rawConfig.raindropApiToken,
      defaultCollection: process.env.DEFAULT_COLLECTION 
        ? parseInt(process.env.DEFAULT_COLLECTION) 
        : rawConfig.defaultCollection,
      maxResults: process.env.MAX_RESULTS 
        ? parseInt(process.env.MAX_RESULTS) 
        : rawConfig.maxResults,
      requestTimeout: process.env.REQUEST_TIMEOUT 
        ? parseInt(process.env.REQUEST_TIMEOUT) 
        : rawConfig.requestTimeout,
    };

    // Validate configuration with Zod
    try {
      const validated = ConfigSchema.parse(envConfig);
      this.logger.debug('Configuration validated successfully', {
        defaultCollection: validated.defaultCollection,
        maxResults: validated.maxResults,
      });
      return validated;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
        throw new Error(`Configuration validation failed: ${errorMessages}`);
      }
      throw error;
    }
  }

  /**
   * Set up MCP protocol handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      this.logger.debug('Handling list_tools request');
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
      const startTime = Date.now();
      
      try {
        const result = await this.handleToolCall(request.params.name, request.params.arguments);
        const duration = Date.now() - startTime;
        this.logger.info('Tool call completed', {
          tool: request.params.name,
          duration: `${duration}ms`,
        });
        return result;
      } catch (error: any) {
        const duration = Date.now() - startTime;
        this.logger.error('Tool call failed', {
          tool: request.params.name,
          duration: `${duration}ms`,
          error: error.message,
        });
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
    this.logger.debug('Executing tool', { toolName, args });
    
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
          const errorMsg = `Unknown tool: ${toolName}`;
          this.logger.warn(errorMsg);
          return {
            content: [
              {
                type: 'text',
                text: errorMsg,
              },
            ],
          };
      }
    } catch (error: any) {
      this.logger.error('Tool execution error', {
        toolName,
        error: error.message,
        stack: error.stack,
      });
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
    this.logger.debug('Searching bookmarks', { query, collectionId });
    
    const endpoint = collectionId 
      ? `/raindrops/${collectionId}` 
      : '/raindrops/0'; // 0 = all bookmarks
    
    const response = await this.axiosClient.get(endpoint, {
      params: {
        search: query,
        perpage: this.config.maxResults,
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

    this.logger.info('Bookmarks found', { count: formatted.length, query });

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
    this.logger.debug('Fetching collections');
    
    const response = await this.axiosClient.get('/collections');
    const collections = response.data.items;
    
    const formatted = collections.map((c: RaindropCollection) => ({
      id: c._id,
      title: c.title,
      count: c.count,
    }));

    this.logger.info('Collections retrieved', { count: formatted.length });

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
    this.logger.debug('Fetching bookmark', { bookmarkId });
    
    const response = await this.axiosClient.get(`/raindrop/${bookmarkId}`);
    const bookmark = response.data.item;

    this.logger.info('Bookmark retrieved', { bookmarkId, title: bookmark.title });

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
    const collectionId = args.collectionId || this.config.defaultCollection;
    
    this.logger.debug('Creating bookmark', {
      url: args.url,
      title: args.title,
      collectionId,
    });
    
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
    this.logger.debug('Fetching tags');
    
    const response = await this.axiosClient.get('/tags');
    const tags = response.data.items;

    this.logger.info('Tags retrieved', { count: tags.length });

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
    this.logger.debug('Filtering by tag', { tag });
    
    const response = await this.axiosClient.get('/raindrops/0', {
      params: {
        tag: tag,
        perpage: this.config.maxResults,
      },
    });

    const bookmarks = response.data.items;
    const formatted = bookmarks.map((b: RaindropBookmark) => ({
      id: b._id,
      title: b.title,
      url: b.link,
      tags: b.tags,
    }));

    this.logger.info('Bookmarks filtered by tag', { tag, count: formatted.length });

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
   * Start the MCP server
   */
  async run(): Promise<void> {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      this.logger.info('Raindrop MCP Server running on stdio', {
        nodeEnv: process.env.NODE_ENV || 'development',
        logLevel: process.env.LOG_LEVEL || 'info',
      });
    } catch (error: any) {
      this.logger.error('Failed to start server', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }
}

// Start the server
const server = new RaindropMCPServer();
server.run().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
