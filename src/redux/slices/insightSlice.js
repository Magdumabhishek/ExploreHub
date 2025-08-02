// src/features/insights/insightSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { db } from '../../services/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  onSnapshot 
} from 'firebase/firestore';

const initialState = {
  insights: [],
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
  currentInsight: null
};

const insightSlice = createSlice({
  name: 'insights',
  initialState,
  reducers: {
    insightsLoading: (state) => {
      state.status = 'loading';
    },
    insightsReceived: (state, action) => {
      state.status = 'succeeded';
      state.insights = action.payload;
    },
    insightsError: (state, action) => {
      state.status = 'failed';
      state.error = action.payload;
    },
    insightAdded: (state, action) => {
      state.insights.unshift(action.payload);
    },
    insightUpdated: (state, action) => {
      const index = state.insights.findIndex(
        insight => insight.id === action.payload.id
      );
      if (index !== -1) {
        state.insights[index] = action.payload;
      }
    },
    insightDeleted: (state, action) => {
      state.insights = state.insights.filter(
        insight => insight.id !== action.payload
      );
    },
    insightLiked: (state, action) => {
      const { insightId, userId } = action.payload;
      const insight = state.insights.find(i => i.id === insightId);
      if (insight) {
        if (!insight.likes) insight.likes = [];
        if (!insight.likes.includes(userId)) {
          insight.likes.push(userId);
        }
      }
    },
    setCurrentInsight: (state, action) => {
      state.currentInsight = action.payload;
    }
  }
});

// Export actions
export const { 
  insightsLoading,
  insightsReceived,
  insightsError,
  insightAdded, 
  insightUpdated, 
  insightDeleted, 
  insightLiked,
  setCurrentInsight
} = insightSlice.actions;

// Export reducer
export default insightSlice.reducer;

// Selectors
export const selectAllInsights = state => state.insights.insights;
export const selectInsightById = (state, insightId) => 
  state.insights.insights.find(insight => insight.id === insightId);
export const selectCurrentInsight = state => state.insights.currentInsight;
export const selectInsightsStatus = state => state.insights.status;
export const selectInsightsError = state => state.insights.error;

// Thunks for Firebase operations
export const fetchInsights = () => async (dispatch) => {
  dispatch(insightsLoading());
  try {
    const querySnapshot = await getDocs(collection(db, 'insights'));
    const insights = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    dispatch(insightsReceived(insights));
  } catch (error) {
    dispatch(insightsError(error.message));
  }
};

export const addInsight = (insightData) => async (dispatch) => {
  try {
    const docRef = await addDoc(collection(db, 'insights'), insightData);
    dispatch(insightAdded({ id: docRef.id, ...insightData }));
    return docRef.id;
  } catch (error) {
    dispatch(insightsError(error.message));
    throw error;
  }
};

export const updateInsight = (insightId, updatedData) => async (dispatch) => {
  try {
    await updateDoc(doc(db, 'insights', insightId), updatedData);
    dispatch(insightUpdated({ id: insightId, ...updatedData }));
  } catch (error) {
    dispatch(insightsError(error.message));
    throw error;
  }
};

export const deleteInsight = (insightId) => async (dispatch) => {
  try {
    await deleteDoc(doc(db, 'insights', insightId));
    dispatch(insightDeleted(insightId));
  } catch (error) {
    dispatch(insightsError(error.message));
    throw error;
  }
};

export const likeInsight = (insightId, userId) => async (dispatch, getState) => {
  try {
    const insight = selectInsightById(getState(), insightId);
    const updatedLikes = [...(insight.likes || []), userId];
    
    await updateDoc(doc(db, 'insights', insightId), {
      likes: updatedLikes
    });
    
    dispatch(insightLiked({ insightId, userId }));
  } catch (error) {
    dispatch(insightsError(error.message));
    throw error;
  }
};

// Real-time listener setup (call this once in your app initialization)
export const setupInsightsListener = () => (dispatch) => {
  const unsubscribe = onSnapshot(collection(db, 'insights'), (snapshot) => {
    const insights = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    dispatch(insightsReceived(insights));
  }, (error) => {
    dispatch(insightsError(error.message));
  });

  return unsubscribe;
};