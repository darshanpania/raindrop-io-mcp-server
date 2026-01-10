import axios, { AxiosInstance } from 'axios';
import { z } from 'zod';
import { Logger, Config, RaindropAPIError, ValidationError, Cache } from './core.js';

// Raindrop API types
export interface RaindropBookmark {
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

export interface RaindropCollection {
  _id: number;
  title: string;
  count: number;
  parent?: { $id: number };
}

// MCP Response type
interface MCPResponse {
  content: Array<{
    type: string;
    text: string;
  }>;
  isError?: boolean;
}

// Input validation schemas
export const SearchBookmarksSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  collectionId: z.number().optional(),
});

export const GetBookmarkSchema = z.object({
  bookmarkId: z.number().int().positive('Bookmark ID must be a positive integer'),
});

export const CreateBookmarkSchema = z.object({
  url: z.string().url('Invalid URL format'),
  title: z.string().min(1, 'Title is required'),
  tags: z.array(z.string()).optional(),
  note: z.string().optional(),
  collectionId: z.number().optional(),
});

export const FilterByTagSchema = z.object({
  tag: z.string().min(1, 'Tag is required'),
});

/**
 * Raindrop.io API Client
 * Handles all API interactions and tool implementations
 */
export class RaindropClient {
  private axiosClient: AxiosInstance;
  private logger: Logger;
  private config: Config;
  private cache: Cache;

  constructor(config: Config, logger: Logger) {
    this.config = config;
    this.logger = logger;
    this.cache = new Cache();

    // Initialize Axios client for Raindrop API
    this.axiosClient = axios.create({
      baseURL: 'https://api.raindrop.io/rest/v1',
      headers: {
        'Authorization': this.config.raindropApiToken.startsWith('Bearer ') 
          ? this.config.raindropApiToken 
          : `Bearer ${this.config.raindropApiToken}`,
        'Content-Type': 'application/json',
      },
      timeout: this.config.requestTimeout,
    });

    // Add request interceptor for logging
    this.axiosClient.interceptors.request.use(
      (config) => {
        this.logger.info('API Request', {
          method: config.method,
          url: config.url,
          params: config.params,
          hasAuth: !!config.headers?.Authorization,
          authPreview: (config.headers?.Authorization as string)?.substring(0, 30) || 'none',
          headers: Object.keys(config.headers || {}),
        });
        return config;
      },
      (error) => {
        this.logger.error('API Request Error', { error: error.message });
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging and error handling
    this.axiosClient.interceptors.response.use(
      (response) => {
        this.logger.trace('API Response', {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error) => {
        const apiError = new RaindropAPIError(
          error.message,
          error.response?.status,
          error.config?.url
        );
        this.logger.error('API Response Error', {
          status: apiError.statusCode,
          message: apiError.message,
          url: apiError.url,
          responseData: error.response?.data,
          requestHeaders: {
            hasAuth: !!error.config?.headers?.Authorization,
          },
        });
        return Promise.reject(apiError);
      }
    );
  }

  /**
   * Search bookmarks in Raindrop.io
   */
  async searchBookmarks(args: any): Promise<MCPResponse> {
    try {
      // Validate input
      const validated = SearchBookmarksSchema.parse(args);

      this.logger.debug('Searching bookmarks', {
        query: validated.query,
        collectionId: validated.collectionId,
      });

      const endpoint = validated.collectionId
        ? `/raindrops/${validated.collectionId}`
        : '/raindrops/0'; // 0 = all bookmarks

      const response = await this.axiosClient.get(endpoint, {
        params: {
          search: validated.query,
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

      this.logger.info('Bookmarks found', { count: formatted.length, query: validated.query });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(formatted, null, 2),
          },
        ],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map(e =>
          `${e.path.join('.')}: ${e.message}`
        ).join(', ');
        throw new ValidationError(`Input validation failed: ${fieldErrors}`);
      }
      throw error;
    }
  }

  /**
   * Get all collections
   */
  async getCollections(): Promise<MCPResponse> {
    this.logger.debug('Fetching collections');

    // Check cache first
    const cached = this.cache.get('collections');
    if (cached) {
      this.logger.debug('Returning cached collections');
      return cached as MCPResponse;
    }

    const response = await this.axiosClient.get('/collections');
    const collections = response.data.items;

    const formatted = collections.map((c: RaindropCollection) => ({
      id: c._id,
      title: c.title,
      count: c.count,
    }));

    const result: MCPResponse = {
      content: [
        {
          type: 'text',
          text: JSON.stringify(formatted, null, 2),
        },
      ],
    };

    // Cache result for 5 minutes
    this.cache.set('collections', result, 300000);
    this.logger.info('Collections retrieved and cached', { count: formatted.length });

    return result;
  }

  /**
   * Get a specific bookmark
   */
  async getBookmark(args: any): Promise<MCPResponse> {
    try {
      // Validate input
      const validated = GetBookmarkSchema.parse(args);

      this.logger.debug('Fetching bookmark', { bookmarkId: validated.bookmarkId });

      const response = await this.axiosClient.get(`/raindrop/${validated.bookmarkId}`);
      const bookmark = response.data.item;

      this.logger.info('Bookmark retrieved', { bookmarkId: validated.bookmarkId, title: bookmark.title });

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
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map(e =>
          `${e.path.join('.')}: ${e.message}`
        ).join(', ');
        throw new ValidationError(`Input validation failed: ${fieldErrors}`);
      }
      throw error;
    }
  }

  /**
   * Create a new bookmark
   */
  async createBookmark(args: any): Promise<MCPResponse> {
    try {
      // Validate input
      const validated = CreateBookmarkSchema.parse(args);

      const collectionId = validated.collectionId || this.config.defaultCollection;

      this.logger.debug('Creating bookmark', {
        url: validated.url,
        title: validated.title,
        collectionId,
      });

      const response = await this.axiosClient.post('/raindrop', {
        link: validated.url,
        title: validated.title,
        tags: validated.tags || [],
        note: validated.note || '',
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
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map(e =>
          `${e.path.join('.')}: ${e.message}`
        ).join(', ');
        throw new ValidationError(`Input validation failed: ${fieldErrors}`);
      }
      throw error;
    }
  }

  /**
   * Get all tags
   */
  async getTags(): Promise<MCPResponse> {
    this.logger.debug('Fetching tags');

    // Check cache first
    const cached = this.cache.get('tags');
    if (cached) {
      this.logger.debug('Returning cached tags');
      return cached as MCPResponse;
    }

    const response = await this.axiosClient.get('/tags');
    const tags = response.data.items;

    const result: MCPResponse = {
      content: [
        {
          type: 'text',
          text: JSON.stringify(tags, null, 2),
        },
      ],
    };

    // Cache result for 5 minutes
    this.cache.set('tags', result, 300000);
    this.logger.info('Tags retrieved and cached', { count: tags.length });

    return result;
  }

  /**
   * Filter bookmarks by tag
   */
  async filterByTag(args: any): Promise<MCPResponse> {
    try {
      // Validate input
      const validated = FilterByTagSchema.parse(args);

      this.logger.debug('Filtering by tag', { tag: validated.tag });

      const response = await this.axiosClient.get('/raindrops/0', {
        params: {
          tag: validated.tag,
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

      this.logger.info('Bookmarks filtered by tag', { tag: validated.tag, count: formatted.length });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(formatted, null, 2),
          },
        ],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map(e =>
          `${e.path.join('.')}: ${e.message}`
        ).join(', ');
        throw new ValidationError(`Input validation failed: ${fieldErrors}`);
      }
      throw error;
    }
  }

  /**
   * Clear cache (useful for testing or manual cache invalidation)
   */
  clearCache(): void {
    this.cache.clear();
    this.logger.debug('Cache cleared');
  }
}
