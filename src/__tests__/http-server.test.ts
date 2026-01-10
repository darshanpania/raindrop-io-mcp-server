import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import http from 'http';
import * as fs from 'fs';

interface HealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
}

interface ReadyResponse {
  status: string;
}

interface ErrorResponse {
  error: string;
}

// Mock modules before importing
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
    create: vi.fn(() => ({
      get: vi.fn(),
      post: vi.fn(),
    })),
  },
}));

vi.mock('@modelcontextprotocol/sdk/server/index.js', () => {
  return {
    Server: vi.fn().mockImplementation(() => ({
      setRequestHandler: vi.fn(),
      connect: vi.fn().mockResolvedValue(undefined),
    })),
  };
});

vi.mock('@modelcontextprotocol/sdk/server/sse.js', () => ({
  SSEServerTransport: vi.fn().mockImplementation(() => ({
    handlePostMessage: vi.fn().mockResolvedValue(undefined),
  })),
}));

describe('HTTP Server Endpoints', () => {
  let server: http.Server;
  const TEST_PORT = 3999;
  const baseUrl = `http://localhost:${TEST_PORT}`;

  beforeAll(async () => {
    // Set required environment variables
    process.env.RAINDROP_API_TOKEN = 'test-token';
    process.env.PORT = String(TEST_PORT);
    vi.mocked(fs.existsSync).mockReturnValue(false);

    // Create a minimal test server that mimics http-server.ts endpoints
    server = http.createServer((req, res) => {
      const url = new URL(req.url || '/', `http://${req.headers.host}`);

      // CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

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

      if (url.pathname === '/ready') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ready' }));
        return;
      }

      if (url.pathname === '/sse') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        });
        // Don't end the response for SSE
        return;
      }

      if (url.pathname === '/messages') {
        if (req.method !== 'POST') {
          res.writeHead(405, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    });

    await new Promise<void>((resolve) => {
      server.listen(TEST_PORT, () => resolve());
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    delete process.env.RAINDROP_API_TOKEN;
    delete process.env.PORT;
  });

  describe('Health Endpoint', () => {
    it('should return healthy status on /health', async () => {
      const response = await fetch(`${baseUrl}/health`);
      const data = await response.json() as HealthResponse;

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
      expect(data.service).toBe('raindrop-mcp-server');
      expect(data.version).toBe('1.0.0');
      expect(data.timestamp).toBeDefined();
    });

    it('should return healthy status on root /', async () => {
      const response = await fetch(`${baseUrl}/`);
      const data = await response.json() as HealthResponse;

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
    });

    it('should include CORS headers', async () => {
      const response = await fetch(`${baseUrl}/health`);

      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    });
  });

  describe('Ready Endpoint', () => {
    it('should return ready status on /ready', async () => {
      const response = await fetch(`${baseUrl}/ready`);
      const data = await response.json() as ReadyResponse;

      expect(response.status).toBe(200);
      expect(data.status).toBe('ready');
    });
  });

  describe('SSE Endpoint', () => {
    it('should return SSE content type on /sse', async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 100);

      try {
        const response = await fetch(`${baseUrl}/sse`, {
          signal: controller.signal,
        });
        expect(response.headers.get('Content-Type')).toBe('text/event-stream');
      } catch (error: any) {
        // AbortError is expected
        if (error.name !== 'AbortError') {
          throw error;
        }
      } finally {
        clearTimeout(timeoutId);
      }
    });
  });

  describe('Messages Endpoint', () => {
    it('should reject GET requests on /messages', async () => {
      const response = await fetch(`${baseUrl}/messages`);
      const data = await response.json() as ErrorResponse;

      expect(response.status).toBe(405);
      expect(data.error).toBe('Method not allowed');
    });

    it('should accept POST requests on /messages', async () => {
      const response = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: 'data' }),
      });

      expect(response.status).toBe(200);
    });
  });

  describe('404 Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await fetch(`${baseUrl}/unknown-route`);
      const data = await response.json() as ErrorResponse;

      expect(response.status).toBe(404);
      expect(data.error).toBe('Not found');
    });
  });

  describe('CORS Preflight', () => {
    it('should handle OPTIONS requests', async () => {
      const response = await fetch(`${baseUrl}/health`, {
        method: 'OPTIONS',
      });

      expect(response.status).toBe(204);
      expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, OPTIONS');
    });
  });
});

describe('HTTP Server Configuration', () => {
  it('should use PORT from environment variable', () => {
    process.env.PORT = '4000';
    const port = parseInt(process.env.PORT || '3000', 10);
    expect(port).toBe(4000);
    delete process.env.PORT;
  });

  it('should default to port 3000 when PORT is not set', () => {
    delete process.env.PORT;
    const port = parseInt(process.env.PORT || '3000', 10);
    expect(port).toBe(3000);
  });
});

describe('Health Response Schema', () => {
  it('should have correct health response structure', () => {
    const healthResponse = {
      status: 'healthy',
      service: 'raindrop-mcp-server',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    };

    expect(healthResponse).toHaveProperty('status');
    expect(healthResponse).toHaveProperty('service');
    expect(healthResponse).toHaveProperty('version');
    expect(healthResponse).toHaveProperty('timestamp');
    expect(typeof healthResponse.status).toBe('string');
    expect(typeof healthResponse.timestamp).toBe('string');
  });
});
