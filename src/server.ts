import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { Logger, Config, loadConfig, ConfigError, ValidationError, RaindropAPIError } from './core.js';
import { RaindropClient } from './raindrop.js';

/**
 * Get tool definitions for MCP protocol
 */
export function getToolDefinitions(): Tool[] {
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
 * Raindrop.io MCP Server
 *
 * Provides AI assistants with access to Raindrop.io bookmarks and collections
 * through the Model Context Protocol.
 */
export class RaindropMCPServer {
  private server: Server;
  private raindropClient: RaindropClient;
  private logger: Logger;
  private config: Config;

  constructor() {
    this.logger = new Logger();
    this.logger.info('Initializing Raindrop MCP Server...');

    // Load configuration
    try {
      this.config = loadConfig(this.logger);
      this.logger.debug('Configuration loaded successfully');
    } catch (error: any) {
      this.logger.error('Failed to load configuration', { error: error.message });
      throw error;
    }

    // Initialize Raindrop API client
    this.raindropClient = new RaindropClient(this.config, this.logger);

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
   * Set up MCP protocol handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      this.logger.debug('Handling list_tools request');
      return {
        tools: getToolDefinitions(),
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
   * Handle tool execution
   */
  private async handleToolCall(toolName: string, args: any): Promise<any> {
    this.logger.debug('Executing tool', { toolName, args });

    try {
      switch (toolName) {
        case 'search_bookmarks':
          return await this.raindropClient.searchBookmarks(args);

        case 'get_collections':
          return await this.raindropClient.getCollections();

        case 'get_bookmark':
          return await this.raindropClient.getBookmark(args);

        case 'create_bookmark':
          return await this.raindropClient.createBookmark(args);

        case 'get_tags':
          return await this.raindropClient.getTags();

        case 'filter_by_tag':
          return await this.raindropClient.filterByTag(args);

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
      let errorMessage = error.message;

      // Enhanced error handling with specific error types
      if (error instanceof ValidationError) {
        errorMessage = `Validation Error: ${error.message}`;
      } else if (error instanceof RaindropAPIError) {
        errorMessage = `API Error${error.statusCode ? ` (${error.statusCode})` : ''}: ${error.message}`;
      } else if (error instanceof ConfigError) {
        errorMessage = `Configuration Error: ${error.message}`;
      }

      this.logger.error('Tool execution error', {
        toolName,
        errorType: error.name,
        error: errorMessage,
        stack: error.stack,
      });

      return {
        content: [
          {
            type: 'text',
            text: errorMessage,
          },
        ],
        isError: true,
      };
    }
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
