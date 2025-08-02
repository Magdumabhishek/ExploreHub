import axios from 'axios';
import API_CONFIG from '../config/api.config';
import firebaseService from './firebase';

// Create an axios instance with default configuration
const api = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Cache for API responses
const apiCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds

// Request interceptor to attach auth token to requests
api.interceptors.request.use(
  async (config) => {
    // Check if we should use cached response
    if (config.method === 'get' && !config.skipCache) {
      const cacheKey = `${config.url}${JSON.stringify(config.params || {})}`;
      const cachedResponse = apiCache.get(cacheKey);
      
      if (cachedResponse && (Date.now() - cachedResponse.timestamp < CACHE_DURATION)) {
        // Return cached response as a promise
        config.adapter = () => {
          return Promise.resolve({
            data: cachedResponse.data,
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
            request: {}
          });
        };
      }
    }
    
    // Add auth token to headers
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors and cache responses
api.interceptors.response.use(
  (response) => {
    // Cache GET responses
    if (response.config.method === 'get' && !response.config.skipCache) {
      const cacheKey = `${response.config.url}${JSON.stringify(response.config.params || {})}`;
      apiCache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now()
      });
    }
    
    return response;
  },
  async (error) => {
    const { status } = error.response || {};
    
    if (status === 401) {
      // Handle unauthorized (e.g., token expired)
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Sign out from Firebase too
      await firebaseService.logout().catch(() => {});
      window.location.href = '/';
    }
    
    return Promise.reject(error);
  }
);

// Clear cache function
export const clearApiCache = () => {
  apiCache.clear();
};

// Auth API
export const authAPI = {
  login: async (credentials) => {
    try {
      const { email, password } = credentials;
      const firebaseAuth = await firebaseService.loginWithEmailPassword(email, password);
      
      // Store token in localStorage
      localStorage.setItem('token', firebaseAuth.token);
      
      // Format user data
      const userData = {
        uid: firebaseAuth.user.uid,
        email: firebaseAuth.user.email,
        name: firebaseAuth.user.displayName || '',
        avatar: firebaseAuth.user.photoURL || '',
        emailVerified: firebaseAuth.user.emailVerified
      };
      
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Verify token with backend (optional)
      try {
        await api.post(API_CONFIG.ENDPOINTS.AUTH.VERIFY_TOKEN, { token: firebaseAuth.token });
      } catch (backendError) {
        console.warn('Backend token verification failed', backendError);
      }
      
      return { data: { token: firebaseAuth.token, user: userData } };
    } catch (error) {
      throw { response: { data: { message: error } } };
    }
  },
  
  register: async (userData) => {
    try {
      const { name, email, password } = userData;
      const firebaseAuth = await firebaseService.registerWithEmailPassword(email, password, name);
      
      // Store token in localStorage
      localStorage.setItem('token', firebaseAuth.token);
      
      // Format user data
      const formattedUser = {
        uid: firebaseAuth.user.uid,
        email: firebaseAuth.user.email,
        name: firebaseAuth.user.displayName || name,
        avatar: firebaseAuth.user.photoURL || '',
        emailVerified: firebaseAuth.user.emailVerified
      };
      
      localStorage.setItem('user', JSON.stringify(formattedUser));
      
      // Verify token with backend (optional)
      try {
        await api.post(API_CONFIG.ENDPOINTS.AUTH.VERIFY_TOKEN, { token: firebaseAuth.token });
      } catch (backendError) {
        console.warn('Backend token verification failed', backendError);
      }
      
      return { data: { token: firebaseAuth.token, user: formattedUser } };
    } catch (error) {
      throw { response: { data: { message: error } } };
    }
  },
  
  socialLogin: async (provider) => {
    try {
      let firebaseAuth;
      
      if (provider === 'google') {
        firebaseAuth = await firebaseService.loginWithGoogle();
      } else if (provider === 'facebook') {
        firebaseAuth = await firebaseService.loginWithFacebook();
      } else {
        throw 'Unsupported provider';
      }
      
      // Store token in localStorage
      localStorage.setItem('token', firebaseAuth.token);
      
      // Format user data
      const userData = {
        uid: firebaseAuth.user.uid,
        email: firebaseAuth.user.email,
        name: firebaseAuth.user.displayName || '',
        avatar: firebaseAuth.user.photoURL || '',
        emailVerified: firebaseAuth.user.emailVerified
      };
      
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Verify token with backend (optional)
      try {
        await api.post(API_CONFIG.ENDPOINTS.AUTH.VERIFY_TOKEN, { token: firebaseAuth.token });
      } catch (backendError) {
        console.warn('Backend token verification failed', backendError);
      }
      
      return { data: { token: firebaseAuth.token, user: userData } };
    } catch (error) {
      throw { response: { data: { message: error } } };
    }
  },
  
  getCurrentUser: async () => {
    try {
      // First try to get the user from Firebase
      const user = await firebaseService.getCurrentUser();
      
      if (!user) {
        console.log('No authenticated user found in Firebase');
        // Clear any stale data
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        throw new Error('No authenticated user found');
      }
      
      console.log('Firebase user found:', user);
      
      // Get fresh token
      const token = await user.getIdToken(true);
      localStorage.setItem('token', token);
      
      // Format user data
      const userData = {
        uid: user.uid,
        email: user.email,
        name: user.displayName || '',
        avatar: user.photoURL || '',
        emailVerified: user.emailVerified,
        // Add these fields if they don't exist in Firebase user
        bio: '',
        location: ''
      };
      
      // Try to get additional user data from localStorage to preserve custom fields
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          // Merge with stored data, but prefer Firebase data for core fields
          userData.bio = parsedUser.bio || '';
          userData.location = parsedUser.location || '';
        }
      } catch (e) {
        console.warn('Failed to parse stored user data', e);
      }
      
      // Save the updated user data
      localStorage.setItem('user', JSON.stringify(userData));
      
      // No backend: skip fetching additional user data
      return { data: userData };

    } catch (error) {
      console.error('getCurrentUser error:', error);
      throw { response: { data: { message: error.message || 'Failed to fetch user data' } } };
    }
  },
  
  updateProfile: async (userData) => {
    try {
      // Update Firebase profile
      const updatedUser = await firebaseService.updateUserProfile(userData);
      
      // Update backend profile
      try {
        const response = await api.put(API_CONFIG.ENDPOINTS.AUTH.UPDATE_PROFILE, userData);
        const mergedUserData = {
          ...updatedUser,
          ...response.data
        };
        localStorage.setItem('user', JSON.stringify(mergedUserData));
        return { data: mergedUserData };
      } catch (backendError) {
        console.warn('Failed to update profile on backend', backendError);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return { data: updatedUser };
      }
    } catch (error) {
      throw { response: { data: { message: error } } };
    }
  },
  
  logout: async () => {
    try {
      await firebaseService.logout();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      clearApiCache(); // Clear API cache on logout
      return { data: null };
    } catch (error) {
      throw { response: { data: { message: error } } };
    }
  }
};

// Helper function to create API methods with caching options
const createApiMethod = (method, endpoint, skipCache = false) => {
  return (params = {}, config = {}) => {
    return api[method](endpoint, params, { ...config, skipCache });
  };
};

// Places API
export const placesAPI = {
  getAllPlaces: (params) => api.get(API_CONFIG.ENDPOINTS.PLACES.ALL, { params }),
  getPlaceById: (id) => api.get(API_CONFIG.ENDPOINTS.PLACES.DETAILS(id)),
  searchPlaces: (query) => api.get(API_CONFIG.ENDPOINTS.PLACES.SEARCH, { params: { query } }),
  savePlace: (placeId) => api.post(API_CONFIG.ENDPOINTS.PLACES.SAVED, { placeId }),
  getSavedPlaces: () => api.get(API_CONFIG.ENDPOINTS.PLACES.SAVED),
  removeSavedPlace: (placeId) => api.delete(API_CONFIG.ENDPOINTS.PLACES.REMOVE_SAVED(placeId)),
};

// Reviews API
export const reviewsAPI = {
  getReviewsByPlace: (placeId) => api.get(API_CONFIG.ENDPOINTS.REVIEWS.BY_PLACE(placeId)),
  getUserReviews: () => api.get(API_CONFIG.ENDPOINTS.REVIEWS.USER_REVIEWS),
  addReview: (placeId, reviewData) => api.post(API_CONFIG.ENDPOINTS.REVIEWS.BY_PLACE(placeId), reviewData),
  updateReview: (reviewId, reviewData) => api.put(API_CONFIG.ENDPOINTS.REVIEWS.UPDATE(reviewId), reviewData),
  deleteReview: (reviewId) => api.delete(API_CONFIG.ENDPOINTS.REVIEWS.DELETE(reviewId)),
};

// User Activity API
export const userAPI = {
  getBrowsingHistory: () => api.get(API_CONFIG.ENDPOINTS.USER.HISTORY),
  clearBrowsingHistory: () => api.delete(API_CONFIG.ENDPOINTS.USER.HISTORY),
  getNotifications: () => api.get(API_CONFIG.ENDPOINTS.USER.NOTIFICATIONS),
  markNotificationAsRead: (notificationId) => api.put(API_CONFIG.ENDPOINTS.USER.NOTIFICATION(notificationId)),
  getUserProfile: () => api.get(API_CONFIG.ENDPOINTS.USER.PROFILE),
};

// Weather API
export const weatherAPI = {
  getCurrentWeather: (location) => api.get(API_CONFIG.ENDPOINTS.WEATHER.CURRENT, { params: { location } }),
  getWeatherForecast: (location) => api.get(API_CONFIG.ENDPOINTS.WEATHER.FORECAST, { params: { location } }),
};

export default api;