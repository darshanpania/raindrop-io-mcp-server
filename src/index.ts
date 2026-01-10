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

// Configuration interface
interface Config {
  raindropApiToken: string;
  defaultCollection?: number;
  maxResults?: number;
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
 * Raindrop.io MCP Server
 * 
 * Provides AI assistants with access to Raindrop.io bookmarks and collections
 * through the Model Context Protocol.
 */
class RaindropMCPServer {
  private server: Server;
  private axiosClient: AxiosInstance;
  private config: Config;

  constructor() {
    // Load configuration
    this.config = this.loadConfig();

    // Initialize Axios client for Raindrop API
    this.axiosClient = axios.create({
      baseURL: 'https://api.raindrop.io/rest/v1',
      headers: {
        'Authorization': `Bearer ${this.config.raindropApiToken}`,
        'Content-Type': 'application/json',
      },
    });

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
  }

  /**
   * Load configuration from config.json or environment variables
   */
  private loadConfig(): Config {
    try {
      const configFile = readFileSync('config.json', 'utf-8');
      return JSON.parse(configFile);
    } catch (error) {
      // Fallback to environment variables
      const apiToken = process.env.RAINDROP_API_TOKEN;
      if (!apiToken) {
        throw new Error('Raindrop API token not found in config.json or RAINDROP_API_TOKEN env var');
      }
      return {
        raindropApiToken: apiToken,
        defaultCollection: process.env.DEFAULT_COLLECTION ? parseInt(process.env.DEFAULT_COLLECTION) : undefined,
        maxResults: 50,
      };
    }
  }

  /**
   * Set up MCP protocol handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.getTools(),
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      return await this.handleToolCall(request.params.name, request.params.arguments);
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
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Raindrop MCP Server running on stdio');
  }
}

// Start the server
const server = new RaindropMCPServer();
server.run().catch(console.error);