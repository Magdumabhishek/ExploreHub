/**
 * Mock Socket.io implementation for development
 * This provides fallback functionality when the real Socket.io server is not available
 */

class MockSocketIO {
  constructor() {
    this.listeners = {};
    this.rooms = new Set();
    this.connected = false;
    console.log('Mock Socket.io initialized');
  }

  // Connect to a mock server
  connect() {
    this.connected = true;
    setTimeout(() => {
      this._trigger('connect');
    }, 500);
    return this;
  }

  // Disconnect from the mock server
  disconnect() {
    this.connected = false;
    this._trigger('disconnect');
    return this;
  }

  // Join a room
  join(room) {
    this.rooms.add(room);
    setTimeout(() => {
      this._trigger('room:joined', room);
    }, 200);
    return this;
  }

  // Leave a room
  leave(room) {
    this.rooms.delete(room);
    setTimeout(() => {
      this._trigger('room:left', room);
    }, 200);
    return this;
  }

  // Emit an event to the mock server
  emit(event, ...args) {
    console.log(`Mock Socket.io emitting: ${event}`, ...args);
    
    // Simulate server echo for testing
    setTimeout(() => {
      if (event === 'message') {
        this._trigger('message', {
          id: `mock-${Date.now()}`,
          text: args[0]?.text || 'Mock message',
          user: args[0]?.user || { id: 'server', name: 'Server' },
          room: args[0]?.room || 'general',
          timestamp: new Date().toISOString()
        });
      }
    }, 300);
    
    return this;
  }

  // Add an event listener
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
    return this;
  }

  // Remove an event listener
  off(event, callback) {
    if (!this.listeners[event]) return this;
    
    if (callback) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    } else {
      delete this.listeners[event];
    }
    
    return this;
  }

  // Listen for an event once
  once(event, callback) {
    const onceCallback = (...args) => {
      this.off(event, onceCallback);
      callback(...args);
    };
    
    return this.on(event, onceCallback);
  }

  // Trigger an event for testing
  _trigger(event, ...args) {
    if (!this.listeners[event]) return;
    
    this.listeners[event].forEach(callback => {
      try {
        callback(...args);
      } catch (error) {
        console.error(`Error in Socket.io mock listener for ${event}:`, error);
      }
    });
  }
}

// Create a singleton instance
const mockSocket = new MockSocketIO();

// Export the mock socket instance and constructor
export { mockSocket, MockSocketIO };

// Default export for easy importing
export default mockSocket;
