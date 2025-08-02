import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendMessage, setCurrentRoom } from '../redux/slices/chatSlice';
import { ref, onValue } from 'firebase/database';
import { db } from '../services/firebase';
import { Box, TextField, Button, List, ListItem, Typography, Avatar } from '@mui/material';
import { Send } from '@mui/icons-material';

const ChatRoom = () => {
  const dispatch = useDispatch();
  const { currentRoom, messages } = useSelector(state => state.chat);
  const { user } = useSelector(state => state.auth);
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!currentRoom) return;

    const messagesRef = ref(db, `chatRooms/${currentRoom.id}/messages`);
    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const loadedMessages = [];
      snapshot.forEach((child) => {
        loadedMessages.push({
          id: child.key,
          ...child.val()
        });
      });
      dispatch(setMessages(loadedMessages));
    });

    return () => {
      off(messagesRef);
    };
  }, [currentRoom, dispatch]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    await dispatch(sendMessage({
      roomId: currentRoom.id,
      content: message
    }));
    setMessage('');
  };

  if (!currentRoom) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100%">
        <Typography>Select a chat room to start messaging</Typography>
      </Box>
    );
  }

  return (
    <Box display="flex" flexDirection="column" height="100%">
      <Box flex={1} overflow="auto" p={2}>
        <List>
          {messages.map((msg) => (
            <ListItem key={msg.id}>
              <Avatar>{msg.senderName.charAt(0)}</Avatar>
              <Box ml={2}>
                <Typography fontWeight="bold">{msg.senderName}</Typography>
                <Typography>{msg.content}</Typography>
                <Typography variant="caption">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </Typography>
              </Box>
            </ListItem>
          ))}
          <div ref={messagesEndRef} />
        </List>
      </Box>
      
      <Box component="form" onSubmit={handleSend} p={2}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Type a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          InputProps={{
            endAdornment: (
              <Button type="submit" endIcon={<Send />}>
                Send
              </Button>
            )
          }}
        />
      </Box>
    </Box>
  );
};

export default ChatRoom;