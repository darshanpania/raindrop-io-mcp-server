import { readFileSync, existsSync } from 'fs';
import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Logger configuration
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
  TRACE = 4,
}

export class Logger {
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

// Custom Error Classes
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export class RaindropAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public url?: string
  ) {
    super(message);
    this.name = 'RaindropAPIError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Cache implementation
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class Cache<T = any> {
  private store = new Map<string, CacheEntry<T>>();

  set(key: string, value: T, ttlMs: number = 300000): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    return entry.value;
  }

  clear(): void {
    this.store.clear();
  }

  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return false;
    }

    return true;
  }
}

// Configuration schema validation with Zod
export const ConfigSchema = z.object({
  raindropApiToken: z.string().min(1, 'Raindrop API token is required'),
  defaultCollection: z.number().optional().default(-1),
  maxResults: z.number().min(1).max(100).optional().default(50),
  requestTimeout: z.number().optional().default(30000),
});

// Configuration interface
export type Config = z.infer<typeof ConfigSchema>;

/**
 * Create configuration with a user-provided token (for HTTP/SSE mode)
 * Each user provides their own Raindrop.io API token
 */
export function createConfigWithToken(raindropApiToken: string): Config {
  return {
    raindropApiToken,
    defaultCollection: parseInt(process.env.DEFAULT_COLLECTION || '-1', 10),
    maxResults: parseInt(process.env.MAX_RESULTS || '50', 10),
    requestTimeout: parseInt(process.env.REQUEST_TIMEOUT || '30000', 10),
  };
}

/**
 * Load configuration from config.json or environment variables (for stdio mode)
 */
export function loadConfig(logger: Logger): Config {
  let rawConfig: any = {};

  // Try loading from config.json first
  if (existsSync('config.json')) {
    try {
      const configFile = readFileSync('config.json', 'utf-8');
      rawConfig = JSON.parse(configFile);
      logger.debug('Loaded configuration from config.json');
    } catch (error: any) {
      logger.warn('Failed to load config.json, falling back to environment variables', {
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
    logger.debug('Configuration validated successfully', {
      defaultCollection: validated.defaultCollection,
      maxResults: validated.maxResults,
    });
    return validated;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      throw new ConfigError(`Configuration validation failed: ${errorMessages}`);
    }
    throw error;
  }
}
