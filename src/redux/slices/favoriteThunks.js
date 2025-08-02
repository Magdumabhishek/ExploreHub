import { createAsyncThunk } from '@reduxjs/toolkit';
import { db } from '../../services/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, setDoc } from 'firebase/firestore';

// Fetch user's favoritePlaceIds from Firestore
export const fetchFavorites = createAsyncThunk(
  'places/fetchFavorites',
  async (uid, { rejectWithValue }) => {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        return userSnap.data().favoritePlaceIds || [];
      } else {
        // If user doc doesn't exist, create it with empty favorites
        await setDoc(userRef, { favoritePlaceIds: [] });
        return [];
      }
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch favorites');
    }
  }
);

// Add a place to user's favorites in Firestore
export const addFavorite = createAsyncThunk(
  'places/addFavorite',
  async ({ uid, placeId }, { rejectWithValue }) => {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { favoritePlaceIds: arrayUnion(placeId) });
      return placeId;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to add favorite');
    }
  }
);

// Remove a place from user's favorites in Firestore
export const removeFavorite = createAsyncThunk(
  'places/removeFavorite',
  async ({ uid, placeId }, { rejectWithValue }) => {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { favoritePlaceIds: arrayRemove(placeId) });
      return placeId;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to remove favorite');
    }
  }
);
