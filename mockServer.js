// Standalone Mock Server for ExploreHub
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory data storage
let connectedUsers = {};
let roomMembers = {};

// Sample location-based rooms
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
    }
  ],
  "Tokyo": [
    {
      id: "tokyo_general",
      name: "Tokyo Travelers",
      location: "Tokyo, Japan",
      members: 112,
      lastActivity: new Date().toISOString()
    }
  ],
  "Paris": [
    {
      id: "paris_general",
      name: "Paris Explorers",
      location: "Paris, France",
      members: 75,
      lastActivity: new Date().toISOString()
    }
  ],
  "Sydney": [
    {
      id: "sydney_general",
      name: "Sydney Adventurers",
      location: "Sydney, Australia",
      members: 63,
      lastActivity: new Date().toISOString()
    }
  ]
};

// Mock chat messages
const generateMockMessages = (roomId) => {
  return [
    {
      id: `msg_${Date.now()}_1`,
      roomId,
      userId: 'system',
      userName: 'System',
      content: 'Welcome to the chat room! Please be respectful to other travelers.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      type: 'system'
    },
    {
      id: `msg_${Date.now()}_2`,
      roomId,
      userId: 'user1',
      userName: 'TravelGuru',
      content: 'Hey everyone! Anyone have recommendations for good local restaurants?',
      timestamp: new Date(Date.now() - 2400000).toISOString(),
      type: 'text'
    },
    {
      id: `msg_${Date.now()}_3`,
      roomId,
      userId: 'user2',
      userName: 'Wanderlust',
      content: 'I found this amazing place yesterday, great local cuisine!',
      timestamp: new Date(Date.now() - 1200000).toISOString(),
      type: 'text'
    }
  ];
};

// API Routes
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
  
  console.log(`[Mock API] Returning ${rooms.length} rooms for location: ${location}`);
  res.json(rooms);
});

// Get chat messages for a room
app.get('/api/community/chat-rooms/:roomId/messages', (req, res) => {
  const roomId = req.params.roomId;
  console.log(`[Mock API] Fetching messages for room: ${roomId}`);
  
  // Generate mock messages
  const messages = generateMockMessages(roomId);
  
  res.json(messages);
});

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

// Create HTTP server
const server = createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`[Socket.io] New connection: ${socket.id}`);
  
  // Store user data from auth
  const userData = socket.handshake.auth.user;
  if (userData && userData.id) {
    connectedUsers[socket.id] = userData;
    console.log(`[Socket.io] User connected: ${userData.name} (${userData.id})`);
  }
  
  // Handle joining a room
  socket.on('join_room', ({ roomId }) => {
    console.log(`[Socket.io] User ${socket.id} joining room: ${roomId}`);
    
    // Join the Socket.io room
    socket.join(roomId);
    
    // Track room membership
    if (!roomMembers[roomId]) {
      roomMembers[roomId] = {};
    }
    
    const user = connectedUsers[socket.id];
    if (user) {
      roomMembers[roomId][user.id] = user;
      
      // Emit room members update to all clients in the room
      const members = Object.values(roomMembers[roomId]);
      io.to(roomId).emit('room_members_update', {
        roomId,
        members,
        count: members.length
      });
      
      // Send a system message about the new user
      io.to(roomId).emit('receive_message', {
        id: `msg_${Date.now()}_system`,
        roomId,
        userId: 'system',
        userName: 'System',
        content: `${user.name} has joined the room`,
        timestamp: new Date().toISOString(),
        type: 'system'
      });
    }
  });
  
  // Handle leaving a room
  socket.on('leave_room', ({ roomId }) => {
    console.log(`[Socket.io] User ${socket.id} leaving room: ${roomId}`);
    
    // Leave the Socket.io room
    socket.leave(roomId);
    
    // Update room membership
    if (roomMembers[roomId] && connectedUsers[socket.id]) {
      const user = connectedUsers[socket.id];
      delete roomMembers[roomId][user.id];
      
      // Emit room members update
      const members = Object.values(roomMembers[roomId]);
      io.to(roomId).emit('room_members_update', {
        roomId,
        members,
        count: members.length
      });
      
      // Send a system message about the user leaving
      io.to(roomId).emit('receive_message', {
        id: `msg_${Date.now()}_system`,
        roomId,
        userId: 'system',
        userName: 'System',
        content: `${user.name} has left the room`,
        timestamp: new Date().toISOString(),
        type: 'system'
      });
    }
  });
  
  // Handle sending a message
  socket.on('send_message', ({ roomId, message }) => {
    console.log(`[Socket.io] Message in room ${roomId}: ${message.content.substring(0, 30)}...`);
    
    // Add server timestamp and ID if not present
    const finalMessage = {
      ...message,
      id: message.id || `msg_${Date.now()}_${socket.id}`,
      timestamp: message.timestamp || new Date().toISOString()
    };
    
    // Broadcast the message to all clients in the room
    io.to(roomId).emit('receive_message', finalMessage);
  });
  
  // Handle typing indicator
  socket.on('typing', ({ roomId, userId, userName, isTyping }) => {
    console.log(`[Socket.io] User ${userName} ${isTyping ? 'is typing' : 'stopped typing'} in room ${roomId}`);
    
    // Broadcast typing status to all other clients in the room
    socket.to(roomId).emit('user_typing', { roomId, userId, userName, isTyping });
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`[Socket.io] Connection disconnected: ${socket.id}`);
    
    const user = connectedUsers[socket.id];
    if (user) {
      // Remove user from all rooms they were in
      Object.keys(roomMembers).forEach(roomId => {
        if (roomMembers[roomId][user.id]) {
          delete roomMembers[roomId][user.id];
          
          // Emit room members update
          const members = Object.values(roomMembers[roomId]);
          io.to(roomId).emit('room_members_update', {
            roomId,
            members,
            count: members.length
          });
          
          // Send a system message about the user disconnecting
          io.to(roomId).emit('receive_message', {
            id: `msg_${Date.now()}_system`,
            roomId,
            userId: 'system',
            userName: 'System',
            content: `${user.name} has disconnected`,
            timestamp: new Date().toISOString(),
            type: 'system'
          });
        }
      });
      
      // Remove user from connected users
      delete connectedUsers[socket.id];
    }
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`[Mock Server] Server running on port ${PORT}`);
  console.log(`[Mock Server] API available at http://localhost:${PORT}/api`);
  console.log(`[Mock Server] Socket.io available at http://localhost:${PORT}`);
});
