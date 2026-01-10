/**
 * Standalone health check script
 * Used for Docker healthcheck and monitoring
 */
import http from 'http';

const HEALTH_CHECK_PORT = process.env.HEALTH_CHECK_PORT || '3000';
const HEALTH_CHECK_HOST = process.env.HEALTH_CHECK_HOST || 'localhost';

const options = {
  hostname: HEALTH_CHECK_HOST,
  port: HEALTH_CHECK_PORT,
  path: '/health',
  method: 'GET',
  timeout: 5000,
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log('Health check passed');
      process.exit(0);
    } else {
      console.error(`Health check failed with status ${res.statusCode}`);
      console.error(data);
      process.exit(1);
    }
  });
});

req.on('error', (error) => {
  console.error('Health check request failed:', error.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('Health check timed out');
  req.destroy();
  process.exit(1);
});

req.end();