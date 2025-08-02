// Mock Socket.io Server for development
import { Server } from "socket.io";
import { createServer } from "http";
import express from "express";

// This file simulates a Socket.io server for development purposes
// In a real application, this would be running on your backend server

let io;
let connectedUsers = {};
let roomMembers = {};

// The port that the mock server will run on - using same port as specified in .env
const PORT = 5000;

// Sample location-based rooms that will be returned by the API
const locationRooms = {
  "New York": [
    {
      id: "ny_general",
      name: "New York City General",
      location: "New York, USA",
      members: 127,
      lastActivity: new Date().toISOString()
    },
    {
      id: "ny_times_square",
      name: "Times Square Meetup",
      location: "Times Square, New York",
      members: 56,
      lastActivity: new Date().toISOString()
    }
  ],
  "London": [
    {
      id: "london_general",
      name: "London Explorers",
      location: "London, UK",
      members: 89,
      lastActivity: new Date().toISOString()
    },
    {
      id: "london_hyde_park",
      name: "Hyde Park Hangout",
      location: "Hyde Park, London",
      members: 42,
      lastActivity: new Date().toISOString()
    }
  ],
  "Tokyo": [
    {
      id: "tokyo_general",
      name: "Tokyo Adventurers",
      location: "Tokyo, Japan",
      members: 73,
      lastActivity: new Date().toISOString()
    }
  ],
  "Paris": [
    {
      id: "paris_general",
      name: "Paris Explorers",
      location: "Paris, France",
      members: 105,
      lastActivity: new Date().toISOString()
    },
    {
      id: "paris_eiffel",
      name: "Eiffel Tower Meetup",
      location: "Eiffel Tower, Paris",
      members: 48,
      lastActivity: new Date().toISOString()
    }
  ],
  "Sydney": [
    {
      id: "sydney_general",
      name: "Sydney Travelers",
      location: "Sydney, Australia",
      members: 62,
      lastActivity: new Date().toISOString()
    }
  ]
};

// Additional locations to support more search queries
const additionalLocations = {
  "San Francisco": [
    {
      id: "sf_general",
      name: "San Francisco Bay",
      location: "San Francisco, USA",
      members: 84,
      lastActivity: new Date().toISOString()
    }
  ],
  "Berlin": [
    {
      id: "berlin_general",
      name: "Berlin Explorers",
      location: "Berlin, Germany",
      members: 67,
      lastActivity: new Date().toISOString()
    }
  ],
  "Rome": [
    {
      id: "rome_general",
      name: "Rome Wanderers",
      location: "Rome, Italy",
      members: 59,
      lastActivity: new Date().toISOString()
    }
  ],
  "Bangkok": [
    {
      id: "bangkok_general",
      name: "Bangkok Adventures",
      location: "Bangkok, Thailand",
      members: 45,
      lastActivity: new Date().toISOString()
    }
  ],
  "Dubai": [
    {
      id: "dubai_general",
      name: "Dubai Explorers",
      location: "Dubai, UAE",
      members: 38,
      lastActivity: new Date().toISOString()
    }
  ]
};

// Combine all location rooms
Object.assign(locationRooms, additionalLocations);

// Mock API endpoints
const mockApi = (app) => {
  // Mock user authentication endpoint
  app.get('/api/user/profile', (req, res) => {
    // Check for Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[Mock API] No valid authentication token provided');
      return res.status(401).json({ message: 'No authenticated user found' });
    }
    
    // In a real app, you would validate the token
    // For mock purposes, we'll just return a mock user
    console.log('[Mock API] Returning mock user profile');
    return res.json({
      id: 'mock-user-123',
      username: 'TestUser',
      email: 'testuser@example.com',
      displayName: 'Test User',
      photoURL: 'https://randomuser.me/api/portraits/lego/1.jpg',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    });
  });

  // Get chat rooms by location
  app.get('/api/community/chat-rooms/location', (req, res) => {
    const location = req.query.location;
    
    if (!location) {
      return res.status(400).json({ error: 'Location parameter is required' });
    }
    
    console.log(`[Mock API] Searching for rooms in location: ${location}`);
    
    // Always create a room for the searched location
    const locationName = location.split(',')[0].trim(); // Get the first part of the location (city name)
    const newRoomId = `${locationName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_general`;
    
    // Check if this room already exists in our predefined rooms
    let rooms = [];
    let roomExists = false;
    
    // Check for exact location match in our predefined rooms
    const exactMatch = Object.keys(locationRooms).find(
      key => key.toLowerCase() === locationName.toLowerCase()
    );
    
    if (exactMatch) {
      console.log(`[Mock API] Found exact match for: ${exactMatch}`);
      rooms = locationRooms[exactMatch];
      roomExists = true;
    } else {
      // Check for partial matches
      Object.keys(locationRooms).forEach(key => {
        if (key.toLowerCase().includes(locationName.toLowerCase()) || 
            locationName.toLowerCase().includes(key.toLowerCase())) {
          console.log(`[Mock API] Found partial match: ${key}`);
          rooms = rooms.concat(locationRooms[key]);
          roomExists = true;
        }
      });
    }
    
    // If no matches found or even if matches were found, always create a room for this specific location
    // This ensures the user can always join a room for their searched location
    const newRoom = {
      id: newRoomId,
      name: `${locationName} Travelers`,
      location: location,
      members: Math.floor(Math.random() * 50) + 10,
      lastActivity: new Date().toISOString()
    };
    
    // Only add the new room if it doesn't already exist with the same ID
    if (!rooms.some(room => room.id === newRoomId)) {
      // Add to our in-memory store
      if (!locationRooms[locationName]) {
        locationRooms[locationName] = [];
      }
      locationRooms[locationName].push(newRoom);
      rooms.unshift(newRoom); // Add to the beginning of the array so it's selected first
    }
    
    // Add a short delay to simulate network
    setTimeout(() => {
      console.log(`[Mock API] Returning ${rooms.length} rooms for location: ${location}`);
      res.json(rooms);
    }, 500);
  });
  
  // Get chat messages for a room
  app.get('/api/community/chat-rooms/:roomId/messages', (req, res) => {
    const roomId = req.params.roomId;
    console.log(`[Mock API] Fetching messages for room: ${roomId}`);
    
    // Generate some sample messages for the room
    const messages = [
      {
        id: `msg_${Date.now()}_1`,
        roomId,
        userId: 'system',
        userName: 'System',
        userAvatar: '',
        type: 'system',
        content: 'Welcome to the chat room! Please be respectful to other members.',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: `msg_${Date.now()}_2`,
        roomId,
        userId: 'user1',
        userName: 'Alex',
        userAvatar: 'https://randomuser.me/api/portraits/men/32.jpg',
        content: 'Hello everyone! Anyone here right now?',
        timestamp: new Date(Date.now() - 1800000).toISOString()
      },
      {
        id: `msg_${Date.now()}_3`,
        roomId,
        userId: 'user2',
        userName: 'Sarah',
        userAvatar: 'https://randomuser.me/api/portraits/women/44.jpg',
        content: 'Hi Alex! I just joined. Are you visiting or local?',
        timestamp: new Date(Date.now() - 900000).toISOString()
      },
      {
        id: `msg_${Date.now()}_4`,
        roomId,
        userId: 'user1',
        userName: 'Alex',
        userAvatar: 'https://randomuser.me/api/portraits/men/32.jpg',
        content: 'Just visiting for a few days! Any recommendations for places to see?',
        timestamp: new Date(Date.now() - 600000).toISOString()
      },
      {
        id: `msg_${Date.now()}_5`,
        roomId,
        userId: 'user3',
        userName: 'Michael',
        userAvatar: 'https://randomuser.me/api/portraits/men/67.jpg',
        content: 'I can recommend some great local spots if you\'re interested!',
        timestamp: new Date(Date.now() - 300000).toISOString()
      }
    ];
    
    // Add a short delay to simulate network
    setTimeout(() => {
      console.log(`[Mock API] Returning ${messages.length} messages for room: ${roomId}`);
      res.json(messages);
    }, 700);
  });
};

export const initMockSocketServer = () => {
  try {
    // Create a simple Express app
    const app = express();
    const httpServer = createServer(app);
    
    // Add middleware
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
      }
      next();
    });
    
    // Parse JSON requests
    app.use(express.json());
    
    // Configure CORS for Socket.io
    io = new Server(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true
      }
    });
    
    // Set up API routes
    mockApi(app);
    
    // Socket.io connection handler
    io.on('connection', (socket) => {
      console.log(`[Socket.io] New connection: ${socket.id}`);
      
      // Store user data when they connect
      socket.on('user_connected', (userData) => {
        console.log(`[Socket.io] User connected:`, userData);
        connectedUsers[socket.id] = userData;
        
        // Send welcome message
        socket.emit('system_message', {
          id: `system_${Date.now()}`,
          content: `Welcome to the chat, ${userData.username}!`,
          timestamp: new Date().toISOString()
        });
      });
      
      // Handle room joining
      socket.on('join_room', ({ roomId, user }) => {
        console.log(`[Socket.io] User ${user.username} joined room: ${roomId}`);
        
        // Join the Socket.io room
        socket.join(roomId);
        
        // Initialize room members if needed
        if (!roomMembers[roomId]) {
          roomMembers[roomId] = {};
        }
        
        // Add user to room members
        roomMembers[roomId][socket.id] = user;
        
        // Notify everyone in the room
        io.to(roomId).emit('room_members_update', {
          roomId,
          members: Object.values(roomMembers[roomId]),
          count: Object.keys(roomMembers[roomId]).length
        });
        
        // Send system message to the room
        io.to(roomId).emit('message', {
          id: `system_${Date.now()}`,
          roomId,
          userId: 'system',
          userName: 'System',
          userAvatar: '',
          type: 'system',
          content: `${user.username} has joined the room.`,
          timestamp: new Date().toISOString()
        });
      });
      
      // Handle room leaving
      socket.on('leave_room', ({ roomId }) => {
        if (roomMembers[roomId] && roomMembers[roomId][socket.id]) {
          const user = roomMembers[roomId][socket.id];
          console.log(`[Socket.io] User ${user.username} left room: ${roomId}`);
          
          // Leave the Socket.io room
          socket.leave(roomId);
          
          // Remove user from room members
          delete roomMembers[roomId][socket.id];
          
          // Notify everyone in the room
          io.to(roomId).emit('room_members_update', {
            roomId,
            members: Object.values(roomMembers[roomId]),
            count: Object.keys(roomMembers[roomId]).length
          });
          
          // Send system message to the room
          io.to(roomId).emit('message', {
            id: `system_${Date.now()}`,
            roomId,
            userId: 'system',
            userName: 'System',
            userAvatar: '',
            type: 'system',
            content: `${user.username} has left the room.`,
            timestamp: new Date().toISOString()
          });
        }
      });
      
      // Handle sending messages
      socket.on('send_message', (message) => {
        console.log(`[Socket.io] Message in room ${message.roomId}:`, message.content);
        
        // Add timestamp if not provided
        if (!message.timestamp) {
          message.timestamp = new Date().toISOString();
        }
        
        // Add unique ID if not provided
        if (!message.id) {
          message.id = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        
        // Broadcast the message to everyone in the room
        io.to(message.roomId).emit('message', message);
      });
      
      // Handle typing indicators
      socket.on('typing', ({ roomId, userId, userName, isTyping }) => {
        // Broadcast typing status to everyone else in the room
        socket.to(roomId).emit('user_typing', { roomId, userId, userName, isTyping });
      });
      
      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`[Socket.io] Disconnected: ${socket.id}`);
        
        // Remove user from all rooms they were in
        Object.keys(roomMembers).forEach(roomId => {
          if (roomMembers[roomId] && roomMembers[roomId][socket.id]) {
            const user = roomMembers[roomId][socket.id];
            
            // Remove user from room members
            delete roomMembers[roomId][socket.id];
            
            // Notify everyone in the room
            io.to(roomId).emit('room_members_update', {
              roomId,
              members: Object.values(roomMembers[roomId]),
              count: Object.keys(roomMembers[roomId]).length
            });
            
            // Send system message to the room
            io.to(roomId).emit('message', {
              id: `system_${Date.now()}`,
              roomId,
              userId: 'system',
              userName: 'System',
              userAvatar: '',
              type: 'system',
              content: `${user.username} has disconnected.`,
              timestamp: new Date().toISOString()
            });
          }
        });
        
        // Remove user from connected users
        delete connectedUsers[socket.id];
      });
    });
    
    // Start the server on the same port as the Vite dev server
    // This will make the mock server available at the same origin
    httpServer.listen(PORT, () => {
      console.log(`[Mock Server] Socket.io server running on port ${PORT}`);
    });
    
    return io;
  } catch (error) {
    console.error('[Mock Server] Error initializing Socket.io server:', error);
    return null;
  }
};

export const getMockSocketServer = () => {
  return io;
};
