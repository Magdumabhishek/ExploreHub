import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchChatRooms, setCurrentRoom } from '../redux/slices/chatSlice';
import {
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Divider,
  CircularProgress,
  Typography,
  Button
} from '@mui/material';
import { Place, Group, AccessTime } from '@mui/icons-material';

const ChatRoomList = ({ onCreateRoom }) => {
  const dispatch = useDispatch();
  const { rooms, status, error } = useSelector(state => state.chat);

  useEffect(() => {
    dispatch(fetchChatRooms());
  }, [dispatch]);

  if (status === 'loading') return <CircularProgress />;
  if (error) return <Typography color="error">{error}</Typography>;

  return (
    <div>
      <Button 
        variant="contained" 
        onClick={onCreateRoom}
        sx={{ mb: 2 }}
      >
        Create New Room
      </Button>

      <List>
        {rooms.map(room => (
          <React.Fragment key={room.id}>
            <ListItem 
              button 
              onClick={() => dispatch(setCurrentRoom(room))}
            >
              <ListItemAvatar>
                <Avatar>
                  <Place />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={room.name}
                secondary={
                  <>
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      <Group fontSize="small" sx={{ mr: 0.5 }} />
                      {room.memberCount} members
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      <AccessTime fontSize="small" sx={{ mr: 0.5 }} />
                      {new Date(room.lastActivity).toLocaleString()}
                    </span>
                  </>
                }
              />
            </ListItem>
            <Divider />
          </React.Fragment>
        ))}
      </List>
    </div>
  );
};

export default ChatRoomList;