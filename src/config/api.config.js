// API Configuration
const API_CONFIG = {
  // Base API URL - update this to your actual backend API URL
  BASE_URL: import.meta.env.VITE_API_URL || '/api',
  
  // API Timeout (in milliseconds)
  TIMEOUT: 10000,
  
  // API Endpoints
  ENDPOINTS: {
    // Auth endpoints
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      SOCIAL_LOGIN: '/auth/social',
      CURRENT_USER: '/auth/me',
      UPDATE_PROFILE: '/auth/profile',
      VERIFY_TOKEN: '/auth/verify-token',
    },
    
    // Places endpoints
    PLACES: {
      ALL: '/places',
      SEARCH: '/places/search',
      DETAILS: (id) => `/places/${id}`,
      SAVED: '/user/saved-places',
      REMOVE_SAVED: (id) => `/user/saved-places/${id}`,
    },
    
    // Reviews endpoints
    REVIEWS: {
      BY_PLACE: (placeId) => `/places/${placeId}/reviews`,
      USER_REVIEWS: '/user/reviews',
      UPDATE: (id) => `/reviews/${id}`,
      DELETE: (id) => `/reviews/${id}`,
    },
    
    // User activity endpoints
    USER: {
      HISTORY: '/user/history',
      NOTIFICATIONS: '/user/notifications',
      NOTIFICATION: (id) => `/user/notifications/${id}`,
      PROFILE: '/user/profile',
    },
    
    // Weather API
    WEATHER: {
      CURRENT: '/weather/current',
      FORECAST: '/weather/forecast',
    }
  }
}

export default API_CONFIG;