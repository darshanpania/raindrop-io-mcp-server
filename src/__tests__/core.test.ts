import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Logger, Cache, ConfigError, RaindropAPIError, ValidationError, loadConfig, ConfigSchema } from '../core.js';
import * as fs from 'fs';

// Mock fs module
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}));

// Mock dotenv
vi.mock('dotenv', () => ({
  default: {
    config: vi.fn(),
  },
}));

describe('Logger', () => {
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Reset env vars
    delete process.env.LOG_LEVEL;
    delete process.env.LOG_JSON;
    delete process.env.LOG_TIMESTAMPS;
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should create logger with default INFO level', () => {
    const logger = new Logger();
    expect(logger).toBeDefined();
  });

  it('should log error messages', () => {
    const logger = new Logger();
    logger.error('Test error', { code: 123 });
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log warn messages', () => {
    const logger = new Logger();
    logger.warn('Test warning');
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log info messages', () => {
    const logger = new Logger();
    logger.info('Test info');
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should NOT log debug messages at default INFO level', () => {
    const logger = new Logger();
    logger.debug('Test debug');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('should log debug messages when LOG_LEVEL=debug', () => {
    process.env.LOG_LEVEL = 'debug';
    const logger = new Logger();
    logger.debug('Test debug');
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should log trace messages when LOG_LEVEL=trace', () => {
    process.env.LOG_LEVEL = 'trace';
    const logger = new Logger();
    logger.trace('Test trace');
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should format messages as JSON when LOG_JSON=true', () => {
    process.env.LOG_JSON = 'true';
    const logger = new Logger();
    logger.info('Test JSON');
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('"message":"Test JSON"')
    );
  });

  it('should include timestamps by default', () => {
    const logger = new Logger();
    logger.info('Test timestamp');
    const call = consoleErrorSpy.mock.calls[0][0];
    expect(call).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('should exclude timestamps when LOG_TIMESTAMPS=false', () => {
    process.env.LOG_TIMESTAMPS = 'false';
    const logger = new Logger();
    logger.info('Test no timestamp');
    const call = consoleErrorSpy.mock.calls[0][0];
    expect(call).not.toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('should include metadata in log output', () => {
    const logger = new Logger();
    logger.info('Test meta', { userId: 123, action: 'test' });
    const call = consoleErrorSpy.mock.calls[0][0];
    expect(call).toContain('userId');
    expect(call).toContain('123');
  });
});

describe('Custom Error Classes', () => {
  it('should create ConfigError with correct properties', () => {
    const error = new ConfigError('Invalid config');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ConfigError');
    expect(error.message).toBe('Invalid config');
  });

  it('should create RaindropAPIError with status and URL', () => {
    const error = new RaindropAPIError('API failed', 404, '/api/test');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('RaindropAPIError');
    expect(error.message).toBe('API failed');
    expect(error.statusCode).toBe(404);
    expect(error.url).toBe('/api/test');
  });

  it('should create ValidationError with correct properties', () => {
    const error = new ValidationError('Invalid input');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ValidationError');
    expect(error.message).toBe('Invalid input');
  });
});

describe('Cache', () => {
  let cache: Cache;
  let dateNowSpy: any;

  beforeEach(() => {
    cache = new Cache();
    dateNowSpy = vi.spyOn(Date, 'now');
  });

  afterEach(() => {
    dateNowSpy.mockRestore();
  });

  it('should store and retrieve values', () => {
    cache.set('test-key', 'test-value', 5000);
    const value = cache.get('test-key');
    expect(value).toBe('test-value');
  });

  it('should return undefined for non-existent keys', () => {
    const value = cache.get('non-existent');
    expect(value).toBeUndefined();
  });

  it('should expire entries after TTL', () => {
    dateNowSpy.mockReturnValue(1000);
    cache.set('test-key', 'test-value', 100); // TTL = 100ms

    // Immediately after setting, value should be available
    dateNowSpy.mockReturnValue(1050);
    expect(cache.get('test-key')).toBe('test-value');

    // After TTL expires, value should be undefined
    dateNowSpy.mockReturnValue(1101);
    expect(cache.get('test-key')).toBeUndefined();
  });

  it('should clear all cache entries', () => {
    cache.set('key1', 'value1');
    cache.set('key2', 'value2');
    cache.clear();
    expect(cache.get('key1')).toBeUndefined();
    expect(cache.get('key2')).toBeUndefined();
  });

  it('should check if key exists and not expired', () => {
    dateNowSpy.mockReturnValue(1000);
    cache.set('test-key', 'test-value', 100);

    dateNowSpy.mockReturnValue(1050);
    expect(cache.has('test-key')).toBe(true);

    dateNowSpy.mockReturnValue(1101);
    expect(cache.has('test-key')).toBe(false);
  });

  it('should handle complex objects as values', () => {
    const complexValue = {
      id: 123,
      name: 'Test',
      tags: ['tag1', 'tag2'],
    };
    cache.set('complex', complexValue);
    const retrieved = cache.get('complex');
    expect(retrieved).toEqual(complexValue);
  });

  it('should use default TTL of 5 minutes if not specified', () => {
    dateNowSpy.mockReturnValue(1000);
    cache.set('test-key', 'test-value'); // No TTL specified

    // Should still be available after 4 minutes
    dateNowSpy.mockReturnValue(1000 + 4 * 60 * 1000);
    expect(cache.get('test-key')).toBe('test-value');

    // Should expire after 5 minutes
    dateNowSpy.mockReturnValue(1000 + 5 * 60 * 1000 + 1);
    expect(cache.get('test-key')).toBeUndefined();
  });
});

describe('Config Loading', () => {
  let logger: Logger;
  let consoleErrorSpy: any;

  beforeEach(() => {
    logger = new Logger();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Reset env vars
    delete process.env.RAINDROP_API_TOKEN;
    delete process.env.DEFAULT_COLLECTION;
    delete process.env.MAX_RESULTS;
    delete process.env.REQUEST_TIMEOUT;

    // Reset mocks
    vi.mocked(fs.existsSync).mockReturnValue(false);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should load config from environment variables', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';
    process.env.DEFAULT_COLLECTION = '1';
    process.env.MAX_RESULTS = '25';
    process.env.REQUEST_TIMEOUT = '5000';

    const config = loadConfig(logger);

    expect(config.raindropApiToken).toBe('test-token');
    expect(config.defaultCollection).toBe(1);
    expect(config.maxResults).toBe(25);
    expect(config.requestTimeout).toBe(5000);
  });

  it('should load config from config.json file', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify({
      raindropApiToken: 'file-token',
      defaultCollection: 2,
      maxResults: 30,
      requestTimeout: 10000,
    }));

    const config = loadConfig(logger);

    expect(config.raindropApiToken).toBe('file-token');
    expect(config.defaultCollection).toBe(2);
    expect(config.maxResults).toBe(30);
    expect(config.requestTimeout).toBe(10000);
  });

  it('should prioritize environment variables over config.json', () => {
    process.env.RAINDROP_API_TOKEN = 'env-token';
    process.env.MAX_RESULTS = '40';

    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify({
      raindropApiToken: 'file-token',
      maxResults: 30,
    }));

    const config = loadConfig(logger);

    expect(config.raindropApiToken).toBe('env-token');
    expect(config.maxResults).toBe(40);
  });

  it('should use default values when not specified', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';

    const config = loadConfig(logger);

    expect(config.defaultCollection).toBe(-1);
    expect(config.maxResults).toBe(50);
    expect(config.requestTimeout).toBe(30000);
  });

  it('should throw ConfigError when API token is missing', () => {
    expect(() => loadConfig(logger)).toThrow(ConfigError);
    expect(() => loadConfig(logger)).toThrow(/Configuration validation failed/);
  });

  it('should throw ConfigError for invalid maxResults', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';
    process.env.MAX_RESULTS = '0'; // Invalid: must be >= 1

    expect(() => loadConfig(logger)).toThrow(ConfigError);
  });

  it('should throw ConfigError for maxResults > 100', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';
    process.env.MAX_RESULTS = '101'; // Invalid: must be <= 100

    expect(() => loadConfig(logger)).toThrow(ConfigError);
  });

  it('should handle config.json read errors gracefully', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';

    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation(() => {
      throw new Error('File read error');
    });

    // Should fall back to env vars and not throw
    const config = loadConfig(logger);
    expect(config.raindropApiToken).toBe('test-token');
  });

  it('should handle invalid JSON in config.json', () => {
    process.env.RAINDROP_API_TOKEN = 'test-token';

    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue('{ invalid json }');

    // Should fall back to env vars and not throw
    const config = loadConfig(logger);
    expect(config.raindropApiToken).toBe('test-token');
  });
});

describe('ConfigSchema', () => {
  it('should validate valid configuration', () => {
    const validConfig = {
      raindropApiToken: 'test-token',
      defaultCollection: -1,
      maxResults: 50,
      requestTimeout: 30000,
    };

    const result = ConfigSchema.safeParse(validConfig);
    expect(result.success).toBe(true);
  });

  it('should reject config without API token', () => {
    const invalidConfig = {
      defaultCollection: -1,
      maxResults: 50,
    };

    const result = ConfigSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });

  it('should reject config with empty API token', () => {
    const invalidConfig = {
      raindropApiToken: '',
      maxResults: 50,
    };

    const result = ConfigSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });

  it('should apply default values', () => {
    const minimalConfig = {
      raindropApiToken: 'test-token',
    };

    const result = ConfigSchema.parse(minimalConfig);
    expect(result.defaultCollection).toBe(-1);
    expect(result.maxResults).toBe(50);
    expect(result.requestTimeout).toBe(30000);
  });
});
