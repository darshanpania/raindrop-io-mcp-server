import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RaindropClient, SearchBookmarksSchema, GetBookmarkSchema, CreateBookmarkSchema, FilterByTagSchema } from '../raindrop.js';
import { Logger, Config, ValidationError } from '../core.js';
import axios from 'axios';

// Mock axios
vi.mock('axios');

describe('Input Validation Schemas', () => {
  describe('SearchBookmarksSchema', () => {
    it('should validate valid search input', () => {
      const result = SearchBookmarksSchema.safeParse({
        query: 'test query',
        collectionId: 123,
      });
      expect(result.success).toBe(true);
    });

    it('should validate search without collectionId', () => {
      const result = SearchBookmarksSchema.safeParse({
        query: 'test query',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty query', () => {
      const result = SearchBookmarksSchema.safeParse({
        query: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing query', () => {
      const result = SearchBookmarksSchema.safeParse({
        collectionId: 123,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('GetBookmarkSchema', () => {
    it('should validate valid bookmark ID', () => {
      const result = GetBookmarkSchema.safeParse({
        bookmarkId: 123,
      });
      expect(result.success).toBe(true);
    });

    it('should reject negative bookmark ID', () => {
      const result = GetBookmarkSchema.safeParse({
        bookmarkId: -1,
      });
      expect(result.success).toBe(false);
    });

    it('should reject zero bookmark ID', () => {
      const result = GetBookmarkSchema.safeParse({
        bookmarkId: 0,
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing bookmark ID', () => {
      const result = GetBookmarkSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('CreateBookmarkSchema', () => {
    it('should validate valid bookmark creation', () => {
      const result = CreateBookmarkSchema.safeParse({
        url: 'https://example.com',
        title: 'Example',
        tags: ['tag1', 'tag2'],
        note: 'Test note',
        collectionId: 123,
      });
      expect(result.success).toBe(true);
    });

    it('should validate minimal bookmark creation', () => {
      const result = CreateBookmarkSchema.safeParse({
        url: 'https://example.com',
        title: 'Example',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid URL', () => {
      const result = CreateBookmarkSchema.safeParse({
        url: 'not-a-url',
        title: 'Example',
      });
      expect(result.success).toBe(false);
    });

    it('should reject empty title', () => {
      const result = CreateBookmarkSchema.safeParse({
        url: 'https://example.com',
        title: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing URL', () => {
      const result = CreateBookmarkSchema.safeParse({
        title: 'Example',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('FilterByTagSchema', () => {
    it('should validate valid tag', () => {
      const result = FilterByTagSchema.safeParse({
        tag: 'javascript',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty tag', () => {
      const result = FilterByTagSchema.safeParse({
        tag: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing tag', () => {
      const result = FilterByTagSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});

describe('RaindropClient', () => {
  let client: RaindropClient;
  let mockAxios: any;
  let logger: Logger;
  let config: Config;

  beforeEach(() => {
    logger = new Logger();
    config = {
      raindropApiToken: 'test-token',
      defaultCollection: -1,
      maxResults: 50,
      requestTimeout: 30000,
    };

    // Create mock axios instance
    mockAxios = {
      get: vi.fn(),
      post: vi.fn(),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    };

    vi.mocked(axios.create).mockReturnValue(mockAxios as any);

    client = new RaindropClient(config, logger);
  });

  describe('Initialization', () => {
    it('should create axios client with correct configuration', () => {
      expect(axios.create).toHaveBeenCalledWith({
        baseURL: 'https://api.raindrop.io/rest/v1',
        headers: {
          'Authorization': 'Bearer test-token',
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      });
    });

    it('should setup request and response interceptors', () => {
      expect(mockAxios.interceptors.request.use).toHaveBeenCalled();
      expect(mockAxios.interceptors.response.use).toHaveBeenCalled();
    });
  });

  describe('searchBookmarks', () => {
    it('should search bookmarks successfully', async () => {
      const mockResponse = {
        data: {
          items: [
            {
              _id: 1,
              title: 'Test Bookmark',
              link: 'https://example.com',
              excerpt: 'Test excerpt',
              note: 'Test note',
              tags: ['test'],
              created: '2024-01-01',
            },
          ],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      const result = await client.searchBookmarks({
        query: 'test',
      });

      expect(mockAxios.get).toHaveBeenCalledWith('/raindrops/0', {
        params: {
          search: 'test',
          perpage: 50,
        },
      });

      expect(result.content[0].text).toContain('Test Bookmark');
      expect(result.content[0].text).toContain('https://example.com');
    });

    it('should search in specific collection', async () => {
      mockAxios.get.mockResolvedValue({ data: { items: [] } });

      await client.searchBookmarks({
        query: 'test',
        collectionId: 123,
      });

      expect(mockAxios.get).toHaveBeenCalledWith('/raindrops/123', expect.any(Object));
    });

    it('should throw ValidationError for invalid input', async () => {
      await expect(client.searchBookmarks({ query: '' })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for missing query', async () => {
      await expect(client.searchBookmarks({})).rejects.toThrow(ValidationError);
    });
  });

  describe('getCollections', () => {
    it('should fetch collections successfully', async () => {
      const mockResponse = {
        data: {
          items: [
            { _id: 1, title: 'Collection 1', count: 10 },
            { _id: 2, title: 'Collection 2', count: 5 },
          ],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      const result = await client.getCollections();

      expect(mockAxios.get).toHaveBeenCalledWith('/collections');
      expect(result.content[0].text).toContain('Collection 1');
      expect(result.content[0].text).toContain('Collection 2');
    });

    it('should cache collections result', async () => {
      const mockResponse = {
        data: {
          items: [{ _id: 1, title: 'Collection 1', count: 10 }],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      // First call should fetch from API
      await client.getCollections();
      expect(mockAxios.get).toHaveBeenCalledTimes(1);

      // Second call should return from cache
      await client.getCollections();
      expect(mockAxios.get).toHaveBeenCalledTimes(1); // Still 1, not called again
    });

    it('should clear cache when clearCache is called', async () => {
      const mockResponse = {
        data: {
          items: [{ _id: 1, title: 'Collection 1', count: 10 }],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      await client.getCollections();
      client.clearCache();

      // After clearing cache, should fetch from API again
      await client.getCollections();
      expect(mockAxios.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('getBookmark', () => {
    it('should fetch bookmark successfully', async () => {
      const mockResponse = {
        data: {
          item: {
            _id: 1,
            title: 'Test Bookmark',
            link: 'https://example.com',
            excerpt: 'Test excerpt',
            note: 'Test note',
            tags: ['test'],
            created: '2024-01-01',
            lastUpdate: '2024-01-02',
          },
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      const result = await client.getBookmark({ bookmarkId: 1 });

      expect(mockAxios.get).toHaveBeenCalledWith('/raindrop/1');
      expect(result.content[0].text).toContain('Test Bookmark');
      expect(result.content[0].text).toContain('https://example.com');
    });

    it('should throw ValidationError for invalid bookmark ID', async () => {
      await expect(client.getBookmark({ bookmarkId: -1 })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for missing bookmark ID', async () => {
      await expect(client.getBookmark({})).rejects.toThrow(ValidationError);
    });
  });

  describe('createBookmark', () => {
    it('should create bookmark with all fields', async () => {
      const mockResponse = {
        data: {
          item: {
            _id: 1,
            title: 'New Bookmark',
            link: 'https://example.com',
          },
        },
      };

      mockAxios.post.mockResolvedValue(mockResponse);

      const result = await client.createBookmark({
        url: 'https://example.com',
        title: 'New Bookmark',
        tags: ['test', 'example'],
        note: 'Test note',
        collectionId: 5,
      });

      expect(mockAxios.post).toHaveBeenCalledWith('/raindrop', {
        link: 'https://example.com',
        title: 'New Bookmark',
        tags: ['test', 'example'],
        note: 'Test note',
        collection: { $id: 5 },
      });

      expect(result.content[0].text).toContain('Bookmark created successfully');
      expect(result.content[0].text).toContain('New Bookmark');
    });

    it('should use default collection when not specified', async () => {
      const mockResponse = {
        data: {
          item: {
            _id: 1,
            title: 'New Bookmark',
            link: 'https://example.com',
          },
        },
      };

      mockAxios.post.mockResolvedValue(mockResponse);

      await client.createBookmark({
        url: 'https://example.com',
        title: 'New Bookmark',
      });

      expect(mockAxios.post).toHaveBeenCalledWith('/raindrop', expect.objectContaining({
        collection: { $id: -1 }, // Default collection
      }));
    });

    it('should throw ValidationError for invalid URL', async () => {
      await expect(client.createBookmark({
        url: 'not-a-url',
        title: 'Test',
      })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for empty title', async () => {
      await expect(client.createBookmark({
        url: 'https://example.com',
        title: '',
      })).rejects.toThrow(ValidationError);
    });
  });

  describe('getTags', () => {
    it('should fetch tags successfully', async () => {
      const mockResponse = {
        data: {
          items: ['javascript', 'typescript', 'testing'],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      const result = await client.getTags();

      expect(mockAxios.get).toHaveBeenCalledWith('/tags');
      expect(result.content[0].text).toContain('javascript');
      expect(result.content[0].text).toContain('typescript');
    });

    it('should cache tags result', async () => {
      const mockResponse = {
        data: {
          items: ['javascript', 'typescript'],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      // First call should fetch from API
      await client.getTags();
      expect(mockAxios.get).toHaveBeenCalledTimes(1);

      // Second call should return from cache
      await client.getTags();
      expect(mockAxios.get).toHaveBeenCalledTimes(1); // Still 1
    });
  });

  describe('filterByTag', () => {
    it('should filter bookmarks by tag', async () => {
      const mockResponse = {
        data: {
          items: [
            {
              _id: 1,
              title: 'JS Bookmark',
              link: 'https://js.example.com',
              tags: ['javascript'],
            },
          ],
        },
      };

      mockAxios.get.mockResolvedValue(mockResponse);

      const result = await client.filterByTag({ tag: 'javascript' });

      expect(mockAxios.get).toHaveBeenCalledWith('/raindrops/0', {
        params: {
          tag: 'javascript',
          perpage: 50,
        },
      });

      expect(result.content[0].text).toContain('JS Bookmark');
      expect(result.content[0].text).toContain('javascript');
    });

    it('should throw ValidationError for empty tag', async () => {
      await expect(client.filterByTag({ tag: '' })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for missing tag', async () => {
      await expect(client.filterByTag({})).rejects.toThrow(ValidationError);
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors', async () => {
      const apiError = new Error('API Error');
      mockAxios.get.mockRejectedValue(apiError);

      await expect(client.getCollections()).rejects.toThrow();
    });

    it('should propagate network errors', async () => {
      const networkError = new Error('Network Error');
      mockAxios.get.mockRejectedValue(networkError);

      await expect(client.searchBookmarks({ query: 'test' })).rejects.toThrow();
    });
  });
});
