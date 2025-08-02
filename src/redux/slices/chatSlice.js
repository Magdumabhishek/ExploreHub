import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { 
  collection, doc, addDoc, getDocs, query, orderBy, 
  serverTimestamp, onSnapshot, updateDoc, deleteDoc
} from 'firebase/firestore';
import { db } from '../../services/firebase';

// Fetch all chat rooms (sorted by last activity)
export const fetchAllChatRooms = createAsyncThunk(
  'chat/fetchAllChatRooms',
  async (_, { rejectWithValue }) => {
    try {
      const q = query(
        collection(db, 'chatRooms'),
        orderBy('lastActivity', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Create a new chat room
export const createNewChatRoom = createAsyncThunk(
  'chat/createNewChatRoom',
  async (roomName, { rejectWithValue }) => {
    try {
      const newRoom = {
        name: roomName,
        members: 0
      };
      const docRef = await addDoc(collection(db, 'chatRooms'), newRoom);
      return { id: docRef.id, ...newRoom };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Send a message to a chat room
export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ roomId, message, imageUrl, user }, { rejectWithValue }) => {
    try {
      const newMessage = {
        userId: user.uid,
        userName: user.name || 'Anonymous',
        userAvatar: user.photoURL || '',
        content: message,
        imageUrl: imageUrl || null,
        timestamp: serverTimestamp()
      };

      // Add message to the subcollection "messages" in the chat room
      await addDoc(
        collection(db, `chatRooms/${roomId}/messages`),
        newMessage
      );

      // Update the room's last activity timestamp
      await updateDoc(doc(db, 'chatRooms', roomId), {
        lastActivity: serverTimestamp()
      });

      return { roomId, message: newMessage };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Real-time listener for messages (call this in your component)
export const listenToMessages = (roomId, dispatch) => {
  const q = query(
    collection(db, `chatRooms/${roomId}/messages`),
    orderBy('timestamp', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    dispatch(updateMessages(messages));
  });
};

// Delete a message from a chat room
export const deleteMessage = createAsyncThunk(
  'chat/deleteMessage',
  async ({ roomId, messageId }, { rejectWithValue }) => {
    try {
      // Delete the message document from Firestore
      await deleteDoc(doc(db, `chatRooms/${roomId}/messages`, messageId));
      return { roomId, messageId };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  rooms: [],
  currentRoom: null,
  messages: [],
  status: 'idle',
  error: null,
  typingUsers: []
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    updateMessages: (state, action) => {
      state.messages = action.payload;
    },
    clearChatState: (state) => initialState
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllChatRooms.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchAllChatRooms.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.rooms = action.payload;
      })
      .addCase(fetchAllChatRooms.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(createNewChatRoom.fulfilled, (state, action) => {
        state.rooms.unshift(action.payload); // Add new room to the top
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        // Remove the deleted message from the state
        state.messages = state.messages.filter(msg => msg.id !== action.payload.messageId);
      });
  }
});

export const { setCurrentRoom, updateMessages, clearChatState } = chatSlice.actions;
export default chatSlice.reducer;