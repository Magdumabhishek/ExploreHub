// Start the mock server directly
import { initMockSocketServer } from './socketServer.js';

console.log('Starting mock Socket.io server...');
try {
  initMockSocketServer();
  console.log('Mock Socket.io server started successfully!');
} catch (error) {
  console.error('Failed to start mock server:', error);
}
