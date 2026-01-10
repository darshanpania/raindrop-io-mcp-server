import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RaindropMCPServer, getToolDefinitions } from '../server.js';
import { RaindropAPIError, ConfigError } from '../core.js';
import * as fs from 'fs';

// Mock modules
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}));

vi.mock('dotenv', () => ({
  default: {
    config: vi.fn(),
  },
}));

vi.mock('axios', () => ({
  default: {
    create: vi.fn(),
  },
}));

vi.mock('@modelcontextprotocol/sdk/server/index.js', () => {
  return {
    Server: vi.fn().mockImplementation(() => ({
      setRequestHandler: vi.fn(),
      connect: vi.fn(),
    })),
  };
});

vi.mock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
  StdioServerTransport: vi.fn(),
}));

describe('Tool Definitions', () => {
  const tools = getToolDefinitions();

  it('should return 6 tools', () => {
    expect(tools).toHaveLength(6);
  });

  it('should define search_bookmarks tool', () => {
    const tool = tools.find(t => t.name === 'search_bookmarks');
    expect(tool).toBeDefined();
    expect(tool?.description).toBeTruthy();
    expect(tool?.inputSchema.type).toBe('object');
    expect(tool?.inputSchema.properties?.query).toBeDefined();
  });

  it('should define get_collections tool', () => {
    const tool = tools.find(t => t.name === 'get_collections');
    expect(tool).toBeDefined();
    expect(tool?.description).toBeTruthy();
    expect(tool?.inputSchema.type).toBe('object');
  });

  it('should define get_bookmark tool', () => {
    const tool = tools.find(t => t.name === 'get_bookmark');
    expect(tool).toBeDefined();
    expect(tool?.inputSchema.properties?.bookmarkId).toBeDefined();
    expect(tool?.inputSchema.required).toContain('bookmarkId');
  });

  it('should define create_bookmark tool', () => {
    const tool = tools.find(t => t.name === 'create_bookmark');
    expect(tool).toBeDefined();
    expect(tool?.inputSchema.properties?.url).toBeDefined();
    expect(tool?.inputSchema.properties?.title).toBeDefined();
    expect(tool?.inputSchema.required).toContain('url');
    expect(tool?.inputSchema.required).toContain('title');
  });

  it('should define get_tags tool', () => {
    const tool = tools.find(t => t.name === 'get_tags');
    expect(tool).toBeDefined();
    expect(tool?.description).toBeTruthy();
  });

  it('should define filter_by_tag tool', () => {
    const tool = tools.find(t => t.name === 'filter_by_tag');
    expect(tool).toBeDefined();
    expect(tool?.inputSchema.properties?.tag).toBeDefined();
    expect(tool?.inputSchema.required).toContain('tag');
  });

  it('should have unique tool names', () => {
    const names = tools.map(t => t.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(names.length);
  });

  it('should have valid JSON Schema for all tools', () => {
    tools.forEach(tool => {
      expect(tool.inputSchema).toHaveProperty('type');
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.inputSchema).toHaveProperty('properties');
    });
  });
});

describe('RaindropMCPServer - Simplified Tests', () => {
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    process.env.RAINDROP_API_TOKEN = 'test-token';
    vi.mocked(fs.existsSync).mockReturnValue(false);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    delete process.env.RAINDROP_API_TOKEN;
  });

  describe('Error Classes', () => {
    it('should create RaindropAPIError with status and URL', () => {
      const error = new RaindropAPIError('API request failed', 404, '/api/test');
      expect(error.statusCode).toBe(404);
      expect(error.url).toBe('/api/test');
      expect(error.name).toBe('RaindropAPIError');
    });

    it('should create ConfigError', () => {
      const error = new ConfigError('Invalid configuration');
      expect(error.name).toBe('ConfigError');
      expect(error.message).toBe('Invalid configuration');
    });

    it('should throw ConfigError when API token is missing', () => {
      delete process.env.RAINDROP_API_TOKEN;
      expect(() => new RaindropMCPServer()).toThrow(ConfigError);
    });
  });
});
