import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { reviewsAPI } from '../../services/api'
import { 
  collection,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';

import { db } from '../../services/firebase';



export const addNewPlace = createAsyncThunk(
  'places/addNewPlace',
  async (placeData, { rejectWithValue, getState }) => {
    try {
      const { user } = getState().auth;
      const docRef = await addDoc(collection(db, 'places'), {
        ...placeData,
        createdAt: serverTimestamp(),
        createdBy: {
          uid: user.uid,
          name: user.displayName || 'Anonymous',
          imageUrl:user.imageUrl || '',
        },
        updatedAt: serverTimestamp()
      });
      
      return { 
        id: docRef.id, 
        ...placeData,
        createdAt: new Date().toISOString(),
        createdBy: {
          uid: user.uid,
          name: user.displayName || 'Anonymous'
        }
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// Async thunks
export const fetchReviews = createAsyncThunk(
  'reviews/fetchReviews',
  async (placeId, { rejectWithValue }) => {
    try {
      const response = await reviewsAPI.getReviewsByPlace(placeId)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch reviews')
    }
  }
)

export const fetchUserReviews = createAsyncThunk(
  'reviews/fetchUserReviews',
  async (_, { rejectWithValue }) => {
    try {
      const response = await reviewsAPI.getUserReviews()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch your reviews')
    }
  }
)

export const addReview = createAsyncThunk(
  'reviews/addReview',
  async ({ placeId, reviewData }, { rejectWithValue }) => {
    try {
      const response = await reviewsAPI.addReview(placeId, reviewData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add review')
    }
  }
)

export const updateReview = createAsyncThunk(
  'reviews/updateReview',
  async ({ reviewId, reviewData }, { rejectWithValue }) => {
    try {
      const response = await reviewsAPI.updateReview(reviewId, reviewData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update review')
    }
  }
)

export const deleteReview = createAsyncThunk(
  'reviews/deleteReview',
  async (reviewId, { rejectWithValue }) => {
    try {
      await reviewsAPI.deleteReview(reviewId)
      return reviewId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete review')
    }
  }
)

const initialState = {
  reviews: [],
  userReviews: [],
  isLoading: false,
  error: null
}

const reviewsSlice = createSlice({
  name: 'reviews',
  initialState,
  reducers: {
    likeReview: (state, action) => {
      const { reviewId } = action.payload
      const review = state.reviews.find(r => r.id === reviewId)
      if (review) {
        review.likes += 1
      }
    }
  },
  extraReducers: (builder) => {
    builder
    .addCase(addNewPlace.fulfilled, (state, action) => {
      state.error = null
      state.isLoading = false;
    })
      // Fetch reviews for a specific place
      .addCase(fetchReviews.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchReviews.fulfilled, (state, action) => {
        state.isLoading = false
        state.reviews = action.payload
      })
      .addCase(fetchReviews.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Fetch user's reviews
      .addCase(fetchUserReviews.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchUserReviews.fulfilled, (state, action) => {
        state.isLoading = false
        state.userReviews = action.payload
      })
      .addCase(fetchUserReviews.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Add a review
      .addCase(addReview.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(addReview.fulfilled, (state, action) => {
        state.isLoading = false
        state.reviews.unshift(action.payload) // Add to beginning of array
        state.userReviews.unshift(action.payload)
      })
      .addCase(addReview.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Update a review
      .addCase(updateReview.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(updateReview.fulfilled, (state, action) => {
        state.isLoading = false
        // Update in both reviews and userReviews arrays
        state.reviews = state.reviews.map(review => 
          review.id === action.payload.id ? action.payload : review
        )
        state.userReviews = state.userReviews.map(review => 
          review.id === action.payload.id ? action.payload : review
        )
      })
      .addCase(updateReview.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
      
      // Delete a review
      .addCase(deleteReview.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(deleteReview.fulfilled, (state, action) => {
        state.isLoading = false
        // Remove from both reviews and userReviews arrays
        state.reviews = state.reviews.filter(review => review.id !== action.payload)
        state.userReviews = state.userReviews.filter(review => review.id !== action.payload)
      })
      .addCase(deleteReview.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
      })
  }
})

export const { likeReview } = reviewsSlice.actions
export default reviewsSlice.reducer
