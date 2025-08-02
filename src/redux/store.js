import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import placesReducer from './slices/placesSlice'
import reviewsReducer from './slices/reviewsSlice'
import chatReducer from './slices/chatSlice'
import categoriesReducer from './slices/categorySlice'
import popularDestinationsReducer from './slices/popularDestinationsSlice'
import insightsReducer from './slices/insightSlice'


export default configureStore({
  reducer: {
    auth: authReducer,
    places: placesReducer,
    reviews: reviewsReducer,
    chat: chatReducer,
    categories: categoriesReducer,
    popularDestinations: popularDestinationsReducer,
    insights:insightsReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
})
