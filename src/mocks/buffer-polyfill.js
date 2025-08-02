// Buffer polyfill for Socket.io in the browser
import { Buffer } from 'buffer';

// Make Buffer available globally
window.Buffer = Buffer;
