import axios from 'axios';
import { getAuth } from 'firebase/auth';
import { io } from 'socket.io-client';

// Use environment variables with proper fallbacks for production
const API_URL = import.meta.env.VITE_API_URL || '/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

console.log('Using Socket.io URL:', SOCKET_URL);

// Create axios instance with base URL
const communityApi = axios.create({
  baseURL: `${API_URL}/community`,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Socket.io connection
let socket = null;

// Initialize socket connection
export const initializeSocket = async () => {
  try {
    // If socket already exists and is connected, return it
    if (socket && socket.connected) {
      return socket;
    }
    
    // Close existing socket if it exists but isn't connected
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    
    const auth = getAuth();
    const user = auth.currentUser;
    
    // Create a default user if not authenticated (for development)
    const userData = user ? {
      id: user.uid,
      username: user.displayName || 'Anonymous',
      avatar: user.photoURL || `https://randomuser.me/api/portraits/${Math.random() > 0.5 ? 'men' : 'women'}/${Math.floor(Math.random() * 100)}.jpg`
    } : {
      id: `guest_${Date.now()}`,
      username: 'Guest User',
      avatar: `https://randomuser.me/api/portraits/${Math.random() > 0.5 ? 'men' : 'women'}/${Math.floor(Math.random() * 100)}.jpg`
    };
    
    // Connect to socket server with user data
    socket = io(SOCKET_URL, {
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      autoConnect: true,
      auth: { user: userData }
    });
    
    // Set up connection event handlers
    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });
    
    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });
    
    return socket;
  } catch (error) {
    console.error('Failed to initialize socket:', error);
    return null;
  }
};

// Get socket instance
export const getSocket = () => {
  return socket;
};

// Add request interceptor to include auth token
communityApi.interceptors.request.use(async (config) => {
  const auth = getAuth();
  const user = auth.currentUser;
  
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Community service functions
export const communityService = {
  init: ({ user }) => {
    if (socket) {
      socket.disconnect();
    }
    
    // Get Firebase auth token for authentication
    const getAuthToken = async () => {
      try {
        const auth = getAuth();
        const currentUser = auth.currentUser;
        if (currentUser) {
          return await currentUser.getIdToken();
        }
        return null;
      } catch (error) {
        console.error('Error getting auth token:', error);
        return null;
      }
    };
    
    // Connect to the Socket.io server with proper auth
    socket = io(SOCKET_URL, {
      auth: async (cb) => {
        const token = await getAuthToken();
        cb({
          token,
          user
        });
      },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });
    
    socket.on('connect', () => {
      console.log('Connected to Socket.io server');
      // Emit user connected event with user data
      socket.emit('user_connected', user);
    });
    
    socket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error);
    });
    
    return socket;
  },
  
  disconnect: () => {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  },
  
  joinRoom: ({ roomId }) => {
    if (socket) {
      socket.emit('join_room', { roomId });
      console.log(`Joined room: ${roomId}`);
    }
  },
  
  leaveRoom: ({ roomId }) => {
    if (socket) {
      socket.emit('leave_room', { roomId });
      console.log(`Left room: ${roomId}`);
    }
  },
  
  sendMessage: ({ roomId, message }) => {
    if (socket) {
      socket.emit('send_message', { roomId, message });
    }
  },
  
  sendTyping: ({ roomId, userId, userName, isTyping }) => {
    if (socket) {
      socket.emit('typing', { roomId, userId, userName, isTyping });
    }
  },
  
  onReceiveMessage: (callback) => {
    if (socket) {
      socket.on('receive_message', callback);
    }
  },
  
  onRoomMembersUpdate: (callback) => {
    if (socket) {
      socket.on('room_members_update', callback);
    }
  },
  
  onUserTyping: (callback) => {
    if (socket) {
      socket.on('user_typing', callback);
    }
  },
  
  // API methods
  fetchChatRoomsByLocation: async (location) => {
    try {
      const response = await communityApi.get('/community/chat-rooms/location', {
        params: { location }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching chat rooms:', error);
      throw error;
    }
  },
  
  fetchChatMessages: async (roomId) => {
    try {
      const response = await communityApi.get(`/community/chat-rooms/${roomId}/messages`);
      return response.data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  },
  
  sendMessageApi: async (message) => {
    try {
      const response = await communityApi.post(`/chat-rooms/${message.roomId}/messages`, message);
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },
  
  getChatRooms: async (searchQuery = '') => {
    try {
      const response = await communityApi.get('/chat-rooms', {
        params: { search: searchQuery }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching chat rooms:', error);
      throw error;
    }
  },
  
  getPopularRooms: async () => {
    try {
      const response = await communityApi.get('/chat-rooms/popular');
      return response.data;
    } catch (error) {
      console.error('Error fetching popular rooms:', error);
      throw error;
    }
  },
  
  createChatRoom: async (roomData) => {
    try {
      const response = await communityApi.post('/chat-rooms', roomData);
      return response.data;
    } catch (error) {
      console.error('Error creating chat room:', error);
      throw error;
    }
  },
  
  uploadImage: async (file) => {
    try {
      // Create form data
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await axios.post(`${API_URL}/upload/chat-image`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return response.data.imageUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  },
  
  getNearbyShops: async (location) => {
    try {
      const response = await communityApi.get('/shops', {
        params: { location }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching nearby shops:', error);
      throw error;
    }
  }
};

export default communityService;