import React from 'react';
import { Box, Typography, Paper, Avatar } from '@mui/material';
import { styled } from '@mui/material/styles';

// Styled components
const MessageBubble = styled(Box)(({ theme, isUser }) => ({
  display: 'flex',
  marginBottom: theme.spacing(2),
  justifyContent: isUser ? 'flex-end' : 'flex-start'
}));

const MessageContent = styled(Paper)(({ theme, isUser }) => ({
  padding: theme.spacing(1.5),
  maxWidth: '70%',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: isUser ? theme.palette.primary.light : theme.palette.background.paper,
  color: isUser ? theme.palette.primary.contrastText : theme.palette.text.primary,
  position: 'relative'
}));

const MessageImage = styled('img')(({ theme }) => ({
  maxWidth: '100%',
  maxHeight: '200px',
  borderRadius: theme.shape.borderRadius,
  marginTop: theme.spacing(1)
}));

/**
 * Chat message component
 * @param {Object} props - Component props
 * @param {Object} props.message - Message data
 * @param {string} props.message.id - Message ID
 * @param {string} props.message.userId - User ID who sent the message
 * @param {string} props.message.userName - User name who sent the message
 * @param {string} props.message.userAvatar - User avatar URL
 * @param {string} props.message.content - Message content
 * @param {string} props.message.image - Message image URL (optional)
 * @param {string} props.message.timestamp - Message timestamp
 * @param {string} props.currentUserId - Current user ID
 */
const ChatMessage = ({ message, currentUserId }) => {
  const isUser = message.userId === currentUserId;
  
  // Format timestamp
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  return (
    <MessageBubble isUser={isUser}>
      {!isUser && (
        <Avatar 
          src={message.userAvatar} 
          alt={message.userName}
          sx={{ width: 36, height: 36, mr: 1 }}
        />
      )}
      <Box>
        <MessageContent isUser={isUser}>
          {!isUser && (
            <Typography variant="subtitle2" color="primary">
              {message.userName}
            </Typography>
          )}
          <Typography variant="body2">
            {message.content}
          </Typography>
          {message.image && (
            <MessageImage src={message.image} alt="Shared image" />
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, textAlign: 'right' }}>
            {formatTime(message.timestamp)}
          </Typography>
        </MessageContent>
      </Box>
      {isUser && (
        <Avatar 
          src={message.userAvatar} 
          alt={message.userName}
          sx={{ width: 36, height: 36, ml: 1 }}
        />
      )}
    </MessageBubble>
  );
};

export default ChatMessage;
