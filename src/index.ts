#!/usr/bin/env node

import { RaindropMCPServer } from './server.js';
import { Logger } from './core.js';

// Initialize logger for startup errors
const logger = new Logger();

// Start the server
const server = new RaindropMCPServer();
server.run().catch((error) => {
  logger.error('Fatal error', { error: error.message, stack: error.stack });
  console.error('Fatal error:', error);
  process.exit(1);
});
