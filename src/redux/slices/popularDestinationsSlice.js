// src/redux/slices/popularDestinationsSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore'
import { db } from '../../services/firebase'

export const fetchPopularDestinations = createAsyncThunk(
  'popularDestinations/fetchPopularDestinations',
  async (count = 6) => {
    const q = query(
      collection(db, 'places'),
      orderBy('rating', 'desc'),
      limit(count)
    )
    
    const querySnapshot = await getDocs(q)
    const destinations = []
    querySnapshot.forEach((doc) => {
      destinations.push({ id: doc.id, ...doc.data() })
    })
    return destinations
  }
)

const popularDestinationsSlice = createSlice({
  name: 'popularDestinations',
  initialState: {
    destinations: [],
    isLoading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPopularDestinations.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchPopularDestinations.fulfilled, (state, action) => {
        state.isLoading = false
        state.destinations = action.payload
      })
      .addCase(fetchPopularDestinations.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message
      })
  }
})

export default popularDestinationsSlice.reducer