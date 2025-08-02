import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useAuth } from '../contexts/AuthContext';
import { 
  fetchAllChatRooms,
  createNewChatRoom,
  sendChatMessage,
  setCurrentRoom, 
  listenToMessages,
  deleteMessage
} from '../redux/slices/chatSlice';
import { Loader } from '@googlemaps/js-api-loader';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Avatar,
  Divider,
  CircularProgress,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Alert,
  Snackbar,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material';
import {
  Send as SendIcon,
  Group as GroupIcon,
  AccessTime as TimeIcon,
  Add as AddIcon,
  LocationOn as LocationIcon,
  Image as ImageIcon,
  Close as CloseIcon,
  AttachFile as AttachFileIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { styled } from '@mui/material/styles';
import { motion } from 'framer-motion';
import moment from 'moment';

// Styled Components
const AppContainer = styled(Container)(({ theme }) => ({
  marginTop: theme.spacing(4),
  marginBottom: theme.spacing(4),
  height: 'calc(100vh - 64px)',
  display: 'flex',
  flexDirection: 'column',
}));

const LayoutContainer = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  gap: '16px',
  '@media (min-width: 900px)': {
    flexDirection: 'row',
  }
});

const RoomListContainer = styled(Paper)(({ theme }) => ({
  flex: '1 1 30%',
  minWidth: 0,
  minHeight: '300px',
  overflow: 'auto',
  padding: theme.spacing(2),
  borderRadius: theme.spacing(2),
  '@media (min-width: 900px)': {
    maxHeight: 'calc(100vh - 180px)',
  }
}));

const ChatContainer = styled(Paper)(({ theme }) => ({
  flex: '1 1 70%',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  borderRadius: theme.spacing(2),
  overflow: 'hidden',
  minHeight: '400px',
  '@media (min-width: 900px)': {
    maxHeight: 'calc(100vh - 180px)',
  }
}));

const MessageList = styled(Box)({
  flexGrow: 1,
  overflow: 'auto',
  padding: 16,
  display: 'flex',
  flexDirection: 'column'
});

const MessageBubble = styled(Box)(({ theme, iscurrentuser }) => ({
  padding: theme.spacing(1.5),
  borderRadius: theme.spacing(2),
  backgroundColor: iscurrentuser ? theme.palette.primary.main : theme.palette.grey[100],
  color: iscurrentuser ? theme.palette.primary.contrastText : theme.palette.text.primary,
  maxWidth: '75%',
  alignSelf: iscurrentuser ? 'flex-end' : 'flex-start',
  marginBottom: theme.spacing(1),
  wordBreak: 'break-word',
  boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
  overflow: 'hidden', // Ensure content doesn't overflow
}));

const SenderName = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  fontSize: '0.75rem',
  marginLeft: theme.spacing(1),
  marginBottom: theme.spacing(0.5),
  color: theme.palette.text.secondary,
}));

const Community = () => {
  const dispatch = useDispatch();
  const getState = useStore().getState;
  const { currentUser } = useAuth();
  const { rooms, currentRoom, messages, status, error } = useSelector(state => state.chat);
  
  const [message, setMessage] = useState('');
  const [roomName, setRoomName] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');
  
  // Photo upload states
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);
  
  // Message deletion states
  const [messageMenuAnchor, setMessageMenuAnchor] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  
  const messageListRef = useRef(null);

  // Fetch chat rooms on mount
  useEffect(() => {
    dispatch(fetchAllChatRooms());
  }, [dispatch]);

  // Set up real-time message listener
  useEffect(() => {
    if (!currentRoom?.id) return;
    const unsubscribe = listenToMessages(currentRoom.id, dispatch);
    return () => unsubscribe && unsubscribe();
  }, [currentRoom, dispatch]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages]);

  // State for location search results
  const [locationResults, setLocationResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [placesService, setPlacesService] = useState(null);
  const [autocompleteService, setAutocompleteService] = useState(null);
  
  // Initialize Google Places API
  useEffect(() => {
    const initGooglePlaces = async () => {
      try {
        const loader = new Loader({
          apiKey: 'AIzaSyBNLrJhOMz6idD05pzwk17mcLQmNZ5laaE', // Replace with your actual Google API key
          version: 'weekly',
          libraries: ['places']
        });
        
        const google = await loader.load();
        const autocompleteServiceInstance = new google.maps.places.AutocompleteService();
        const placesServiceInstance = new google.maps.places.PlacesService(document.createElement('div'));
        
        setAutocompleteService(autocompleteServiceInstance);
        setPlacesService(placesServiceInstance);
      } catch (error) {
        console.error('Error loading Google Places API:', error);
        showSnackbar('Failed to load location search. Please try again later.', 'error');
      }
    };
    
    initGooglePlaces();
  }, []);
  
  // Deduplicate rooms with the same name
  useEffect(() => {
    if (rooms.length > 0) {
      // Check for duplicate room names (case insensitive)
      const roomNames = new Set();
      const duplicates = [];
      
      rooms.forEach(room => {
        const lowerName = room.name.toLowerCase();
        if (roomNames.has(lowerName)) {
          duplicates.push(room.id);
        } else {
          roomNames.add(lowerName);
        }
      });
      
      // If duplicates found, we could handle them here
      // In a real app, you would delete duplicates from the database
      if (duplicates.length > 0) {
        console.log('Duplicate rooms found:', duplicates);
        // In a real app: dispatch(deleteDuplicateRooms(duplicates));
      }
    }
  }, [rooms]);
  
  // Handle location search with Google Places API
  const handleLocationSearch = useCallback((searchTerm) => {
    setRoomName(searchTerm);
    
    if (!searchTerm.trim() || !autocompleteService) {
      setLocationResults([]);
      return;
    }
    
    setIsSearching(true);
    
    // Get predictions from Google Places Autocomplete
    autocompleteService.getPlacePredictions(
      {
        input: searchTerm,
        types: ['(cities)'], // Restrict to cities
      },
      (predictions, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
          setLocationResults([]);
          setIsSearching(false);
          return;
        }
        
        // Transform predictions to a more usable format
        const results = predictions.map(prediction => ({
          id: prediction.place_id,
          name: prediction.structured_formatting.main_text,
          description: prediction.structured_formatting.secondary_text,
          fullName: `${prediction.structured_formatting.main_text}, ${prediction.structured_formatting.secondary_text}`
        }));
        
        setLocationResults(results);
        setIsSearching(false);
      }
    );
  }, [autocompleteService]);
  
  // Handle joining a room based on location
  const handleJoinLocationRoom = async (locationName) => {
    if (!locationName.trim()) return;
    
    try {
      // Check if room already exists for this location (case insensitive)
      const existingRoom = rooms.find(room => 
        room.name.toLowerCase() === locationName.toLowerCase()
      );
      
      if (existingRoom) {
        // If room exists, join it
        await dispatch(setCurrentRoom(existingRoom));
        
        // Get the number of active users in the room
        const activeUsers = existingRoom.activeUsers || 0;
        const userCountText = activeUsers === 1 
          ? '1 person online' 
          : `${activeUsers} people online`;
        
        showSnackbar(`Joined ${existingRoom.name} community (${userCountText})`, 'success');
        return existingRoom; // Return the room that was joined
      } else {
        // First check if a room with similar name exists (to prevent near-duplicates)
        const similarRoom = rooms.find(room => {
          const locationMainPart = locationName.toLowerCase().split(',')[0].trim();
          const roomMainPart = room.name.toLowerCase().split(',')[0].trim();
          return roomMainPart.includes(locationMainPart) || locationMainPart.includes(roomMainPart);
        });
        
        if (similarRoom) {
          // If similar room exists, join that instead
          await dispatch(setCurrentRoom(similarRoom));
          
          const activeUsers = similarRoom.activeUsers || 0;
          const userCountText = activeUsers === 1 
            ? '1 person online' 
            : `${activeUsers} people online`;
            
          showSnackbar(`Joined similar community: ${similarRoom.name} (${userCountText})`, 'success');
          return similarRoom; // Return the room that was joined
        } else {
          // Create new room if no similar room exists
          const result = await dispatch(createNewChatRoom(locationName.trim()));
          if (result.meta.requestStatus === 'fulfilled') {
            // Refresh rooms list
            await dispatch(fetchAllChatRooms()); 
            
            // Get the updated rooms list
            const updatedRooms = getState().chat.rooms;
            
            // Find the newly created room
            const newRoom = updatedRooms.find(r => r.name.toLowerCase() === locationName.toLowerCase());
            if (newRoom) {
              await dispatch(setCurrentRoom(newRoom));
              showSnackbar(`Created and joined ${locationName} community (1 person online)`, 'success');
              return newRoom; // Return the room that was joined
            }
          }
        }
      }
    } catch (error) {
      console.error('Error joining room:', error);
      showSnackbar('Failed to join community', 'error');
      throw error; // Rethrow to handle in the caller
    } finally {
      setRoomName('');
      setLocationResults([]);
    }
  };

  // Handle file selection
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      showSnackbar('Only image files are supported', 'error');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showSnackbar('Image size must be less than 5MB', 'error');
      return;
    }
    
    setSelectedImage(file);
    
    // Create image preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);
  };
  
  // Clear selected image
  const handleClearImage = () => {
    setSelectedImage(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Function to upload image to storage
  const uploadImageToStorage = async (file) => {
    
    return new Promise((resolve) => {
     
      setTimeout(() => {
        
        resolve(imagePreview);
      }, 1000);
    });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!message.trim() && !selectedImage) || !currentRoom?.id || !currentUser) return;
    
    try {
      setIsUploading(true);
      
      // If there's an image, upload it first
      let imageUrl = null;
      if (selectedImage) {
        console.log('Uploading image...');
        imageUrl = await uploadImageToStorage(selectedImage);
        console.log('Image uploaded:', imageUrl ? 'success' : 'failed');
      }
      
      // Prepare message content
      const messageContent = message.trim();
      
      console.log('Sending message with image:', { hasText: !!messageContent, hasImage: !!imageUrl });
      
      // Get user from Redux store if available
      const reduxUser = getState().auth?.user;
      
      // Send message with optional image
      await dispatch(sendChatMessage({
        roomId: currentRoom.id,
        message: messageContent,
        imageUrl: imageUrl,
        user: {
          uid: currentUser.uid,
          // Use Redux user's name/displayName if available, otherwise use AuthContext's name/displayName, or fallback to 'Anonymous'
          name: reduxUser?.name || reduxUser?.displayName || currentUser.displayName || currentUser.name || 'Anonymous',
          photoURL: reduxUser?.photoURL || currentUser.photoURL
        }
      }));
      
      setMessage('');
      setSelectedImage(null);
      setImagePreview('');
      setIsUploading(false);
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setIsUploading(false);
      showSnackbar('Failed to send message', 'error');
    }
  };

  // Message menu handlers
  const handleMessageMenuOpen = (event, message) => {
    // Only allow users to delete their own messages
    if (message.userId === currentUser?.uid) {
      setMessageMenuAnchor(event.currentTarget);
      setSelectedMessage(message);
    }
  };

  const handleMessageMenuClose = () => {
    setMessageMenuAnchor(null);
  };

  const handleDeleteMessageClick = () => {
    setDeleteConfirmOpen(true);
    handleMessageMenuClose();
  };

  const handleDeleteConfirmClose = () => {
    setDeleteConfirmOpen(false);
  };

  const handleDeleteMessage = async () => {
    if (!selectedMessage || !currentRoom) return;
    
    try {
      await dispatch(deleteMessage({
        roomId: currentRoom.id,
        messageId: selectedMessage.id
      }));
      showSnackbar('Message deleted successfully', 'success');
    } catch (error) {
      showSnackbar('Failed to delete message', 'error');
    }
    
    setDeleteConfirmOpen(false);
    setSelectedMessage(null);
  };

  const showSnackbar = (message, severity = 'info') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  return (
    <AppContainer maxWidth="xl">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ height: '100%' }}>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: 3 }}>
          Community Chat
        </Typography>
        
        {/* Message Menu */}
        <Menu
          anchorEl={messageMenuAnchor}
          open={Boolean(messageMenuAnchor)}
          onClose={handleMessageMenuClose}
        >
          <MenuItem onClick={handleDeleteMessageClick} sx={{ color: 'error.main' }}>
            <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
            Delete Message
          </MenuItem>
        </Menu>
        
        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteConfirmOpen}
          onClose={handleDeleteConfirmClose}
        >
          <DialogTitle>Delete Message</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to delete this message? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteConfirmClose}>Cancel</Button>
            <Button onClick={handleDeleteMessage} color="error" autoFocus>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
        
        <Snackbar
          open={snackbarOpen}
          autoHideDuration={6000}
          onClose={handleSnackbarClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{ width: '100%' }}>
            {snackbarMessage}
          </Alert>
        </Snackbar>
        
        <LayoutContainer>
          {/* Room List Section */}
          <RoomListContainer>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold', mb: 2 }}>
              Chat Rooms
            </Typography>
            
            {/* Location Search and Room Creation */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" gutterBottom>
                Find a destination community
              </Typography>
              
              <Box sx={{ position: 'relative' }}>
                <TextField
                  fullWidth
                  variant="outlined"
                  placeholder="Search for a destination..."
                  value={roomName}
                  onChange={(e) => handleLocationSearch(e.target.value)}
                  sx={{ mb: 1 }}
                  InputProps={{
                    endAdornment: (
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {roomName && (
                          <Button
                            size="small"
                            onClick={() => setRoomName('')}
                          >
                            Clear
                          </Button>
                        )}
                      </Box>
                    ),
                  }}
                />
                
                {/* Google Places API Location Suggestions */}
                {roomName && locationResults.length > 0 && (
                  <Paper sx={{ 
                    position: 'absolute', 
                    width: '100%', 
                    zIndex: 10,
                    maxHeight: '300px',
                    overflow: 'auto',
                    mt: 0.5,
                    boxShadow: 3
                  }}>
                    {locationResults.map((location) => (
                      <Box 
                        key={location.id}
                        sx={{ 
                          p: 1.5, 
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' }
                        }}
                        onClick={() => {
                          // Simple direct approach - no async/await
                          setRoomName(location.fullName);
                          
                          // Check if room already exists
                          const existingRoom = rooms.find(room => 
                            room.name.toLowerCase() === location.fullName.toLowerCase()
                          );
                          
                          if (existingRoom) {
                            // If room exists, join it directly
                            dispatch(setCurrentRoom(existingRoom));
                            showSnackbar(`Joined ${existingRoom.name} community`, 'success');
                          } else {
                            // Create a new room
                            dispatch(createNewChatRoom(location.fullName))
                              .then(result => {
                                if (result.meta.requestStatus === 'fulfilled') {
                                  // Set this as the current room
                                  const newRoom = result.payload;
                                  dispatch(setCurrentRoom(newRoom));
                                  showSnackbar(`Created and joined ${location.fullName} community`, 'success');
                                }
                              })
                              .catch(err => {
                                console.error('Error creating room:', err);
                                showSnackbar('Failed to create room', 'error');
                              });
                          }
                          
                          // Clear search results
                          setLocationResults([]);
                        }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Avatar sx={{ width: 24, height: 24, bgcolor: 'primary.main' }}>
                            <FaMapMarkerAlt fontSize="small" />
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>{location.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{location.description}</Typography>
                          </Box>
                        </Stack>
                      </Box>
                    ))}
                  </Paper>
                )}
                
                {isSearching && (
                  <Box sx={{ 
                    position: 'absolute', 
                    width: '100%', 
                    zIndex: 10,
                    p: 2,
                    mt: 0.5,
                    display: 'flex',
                    justifyContent: 'center'
                  }}>
                    <CircularProgress size={24} />
                  </Box>
                )}
                
                {roomName && locationResults.length === 0 && !isSearching && roomName.length > 2 && (
                  <Paper sx={{ 
                    position: 'absolute', 
                    width: '100%', 
                    zIndex: 10,
                    p: 2,
                    mt: 0.5,
                    boxShadow: 3,
                    textAlign: 'center'
                  }}>
                    <Typography variant="body2" color="text.secondary">
                      No locations found. Try a different search term.
                    </Typography>
                  </Paper>
                )}
              </Box>
              
              <Button
                fullWidth
                variant="contained"
                onClick={() => {
                  if (!roomName.trim()) return;
                  
                  // Check if room already exists
                  const existingRoom = rooms.find(room => 
                    room.name.toLowerCase() === roomName.toLowerCase()
                  );
                  
                  if (existingRoom) {
                    // If room exists, join it directly
                    dispatch(setCurrentRoom(existingRoom));
                    showSnackbar(`Joined ${existingRoom.name} community`, 'success');
                    setRoomName('');
                  } else {
                    // Create a new room
                    dispatch(createNewChatRoom(roomName))
                      .then(result => {
                        if (result.meta.requestStatus === 'fulfilled') {
                          // Set this as the current room
                          const newRoom = result.payload;
                          dispatch(setCurrentRoom(newRoom));
                          showSnackbar(`Created and joined ${roomName} community`, 'success');
                          setRoomName('');
                        }
                      })
                      .catch(err => {
                        console.error('Error creating room:', err);
                        showSnackbar('Failed to create room', 'error');
                      });
                  }
                }}
                disabled={!roomName.trim() || status === 'loading'}
                startIcon={<LocationIcon />}
                sx={{ mt: 1 }}
              >
                Join Location Community
              </Button>
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            {status === 'loading' ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress />
                <Typography variant="body2" sx={{ ml: 2, alignSelf: 'center' }}>
                  Loading rooms...
                </Typography>
              </Box>
            ) : rooms.length > 0 ? (
              <>
                <List sx={{ overflow: 'auto' }}>
                  {rooms.map(room => (
                    <Paper
                      key={room.id}
                      elevation={currentRoom?.id === room.id ? 2 : 0}
                      sx={{
                        mb: 2,
                        borderRadius: 2,
                        overflow: 'hidden',
                        border: currentRoom?.id === room.id ? 2 : 1,
                        borderColor: currentRoom?.id === room.id ? 'primary.main' : 'divider',
                      }}
                    >
                    {/* Room header with location image */}
                    <Box
                      sx={{
                        height: 60,
                        position: 'relative',
                        backgroundImage: `url(https://source.unsplash.com/featured/?${encodeURIComponent(room.name)})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          bgcolor: 'rgba(0,0,0,0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          px: 2,
                        }}
                      >
                        <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 'bold' }}>
                          {room.name}
                        </Typography>
                        
                        {/* Online indicator */}
                        <Box
                          sx={{
                            ml: 'auto',
                            bgcolor: 'rgba(255,255,255,0.9)',
                            borderRadius: 10,
                            px: 1,
                            py: 0.5,
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: 'success.main',
                              mr: 0.5,
                            }}
                          />
                          <Typography variant="caption" sx={{ fontWeight: 'medium' }}>
                            {room.activeUsers === 1 ? '1 person online' : `${room.activeUsers || 0} people online`}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                    
                    {/* Room info and actions */}
                    <Box sx={{ p: 2 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                        <TimeIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          {room.lastActivity ? moment(room.lastActivity.toDate()).fromNow() : 'Just now'}
                        </Typography>
                      </Stack>
                      
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        Join travelers exploring {room.name} and share your experiences!
                      </Typography>
                      
                      <Stack direction="row" spacing={1}>
                        <Button
                          variant="contained"
                          color="primary"
                          fullWidth
                          onClick={() => dispatch(setCurrentRoom(room))}
                        >
                          {currentRoom?.id === room.id ? 'Currently In Room' : 'Join Room'}
                        </Button>
                      </Stack>
                    </Box>
                  </Paper>
                ))}
              </List>
              </>
            ) : (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <GroupIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No chat rooms yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Create a new room to start chatting
                </Typography>
              </Box>
            )}
          </RoomListContainer>
          
          {/* Chat Section */}
          {currentRoom ? (
            <ChatContainer>
              <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Avatar>
                    <GroupIcon />
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h6" noWrap>{currentRoom.name}</Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {currentRoom.createdAt && `Created ${moment(currentRoom.createdAt.toDate()).fromNow()}`}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
              
              <MessageList ref={messageListRef}>
                {messages.length > 0 ? (
                  messages.map((msg) => (
                    <Box key={msg.id || msg.timestamp} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ ml: 1, fontWeight: 'medium', color: 'text.secondary' }}>
                          {msg.userName || 'Anonymous'}
                        </Typography>
                        
                        {msg.userId === currentUser?.uid && (
                          <IconButton
                            size="small"
                            onClick={(e) => handleMessageMenuOpen(e, msg)}
                            sx={{ 
                              p: 0.5, 
                              mr: 1, 
                              bgcolor: 'action.hover',
                              color: 'text.primary',
                              '&:hover': { bgcolor: 'action.selected' }
                            }}
                          >
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                      <MessageBubble iscurrentuser={msg.userId === currentUser?.uid ? 1 : 0}>
                        {msg.content && <Typography sx={{ mb: msg.imageUrl ? 1 : 0, fontWeight: msg.imageUrl ? 'medium' : 'normal' }}>{msg.content}</Typography>}
                        
                        {msg.imageUrl && (
                          <Box 
                            sx={{ 
                              mt: msg.content ? 1 : 0, 
                              mb: 0,
                              borderRadius: 1,
                              overflow: 'hidden',
                              display: 'inline-block',
                              cursor: 'pointer',
                              backgroundColor: 'background.paper',
                              border: '1px solid',
                              borderColor: 'divider',
                              borderWidth: '1px',
                              lineHeight: 0, // Remove extra space
                              fontSize: 0, // Remove extra space
                              '&:hover': {
                                opacity: 0.9
                              }
                            }}
                            onClick={() => window.open(msg.imageUrl, '_blank')}
                          >
                            <img 
                              src={msg.imageUrl} 
                              alt="Shared image" 
                              style={{ 
                                maxWidth: '250px', 
                                maxHeight: '200px',
                                display: 'block',
                                objectFit: 'contain',
                                margin: 0,
                                padding: 0
                              }} 
                            />
                          </Box>
                        )}
                        
                        <Typography variant="caption" sx={{ 
                          display: 'block',
                          textAlign: msg.userId === currentUser?.uid ? 'right' : 'left',
                          opacity: 0.7
                        }}>
                          {msg.timestamp ? moment(msg.timestamp.toDate()).format('h:mm A') : 'Just now'}
                        </Typography>
                      </MessageBubble>
                    </Box>
                  ))
                ) : (
                  <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">
                      No messages yet. Start the conversation!
                    </Typography>
                  </Box>
                )}
              </MessageList>
              
              {/* Image Preview */}
              {imagePreview && (
                <Box sx={{ 
                  p: 2, 
                  borderTop: 1, 
                  borderColor: 'divider',
                  position: 'relative'
                }}>
                  <Box sx={{ 
                    position: 'relative',
                    display: 'inline-block',
                    maxWidth: '250px',
                    borderRadius: 1,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderWidth: '1px',
                    lineHeight: 0,
                    fontSize: 0
                  }}>
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      style={{ 
                        maxWidth: '250px', 
                        maxHeight: '150px', 
                        display: 'block',
                        objectFit: 'contain',
                        margin: 0,
                        padding: 0
                      }} 
                    />
                    <IconButton 
                      size="small" 
                      onClick={handleClearImage}
                      sx={{ 
                        position: 'absolute', 
                        top: 4, 
                        right: 4, 
                        bgcolor: 'rgba(0,0,0,0.5)',
                        color: 'white',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                        p: 0.5
                      }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              )}
              
              {/* Message Input */}
              <Box 
                component="form" 
                onSubmit={handleSendMessage}
                sx={{ 
                  p: 2, 
                  borderTop: imagePreview ? 0 : 1, 
                  borderColor: 'divider',
                  display: 'flex',
                  gap: 1,
                  alignItems: 'flex-end'
                }}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  ref={fileInputRef}
                />
                
                <IconButton 
                  color="primary" 
                  onClick={() => fileInputRef.current.click()}
                  disabled={isUploading}
                  sx={{ height: '56px' }}
                >
                  <AttachFileIcon />
                </IconButton>
                
                <TextField
                  fullWidth
                  placeholder="Type a message..."
                  variant="outlined"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  multiline
                  maxRows={4}
                  disabled={isUploading}
                />
                
                <Button 
                  type="submit"
                  variant="contained" 
                  disabled={((!message.trim() && !selectedImage) || isUploading)}
                  endIcon={isUploading ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                  sx={{ height: '56px', minWidth: '100px' }}
                >
                  {isUploading ? 'Sending...' : 'Send'}
                </Button>
              </Box>
            </ChatContainer>
          ) : (
            <ChatContainer>
              <Box sx={{ 
                height: '100%',
                display: 'flex', 
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                p: 4
              }}>
                <GroupIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="h5" gutterBottom align="center">
                  No room selected
                </Typography>
                <Typography color="text.secondary" align="center">
                  Select a chat room from the list to start messaging
                </Typography>
              </Box>
            </ChatContainer>
          )}
        </LayoutContainer>
      </motion.div>
    </AppContainer>
  );
};

export default Community;