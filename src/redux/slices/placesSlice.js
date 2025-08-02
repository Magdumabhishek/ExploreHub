import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { googleMapsService } from '../../services/googleMapsService';
import { collection, addDoc, getDocs, serverTimestamp, doc, getDoc, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { fetchFavorites, addFavorite, removeFavorite } from './favoriteThunks';

// Async Thunks
export const fetchPlaces = createAsyncThunk(
  'places/fetchPlaces',
  async (params, { rejectWithValue }) => {
    try {
      const results = await googleMapsService.getNearbyPlaces(
        params.location || { lat: 0, lng: 0 },
        params.radius || 50000,
        params.type || null
      );
      return results.map(place => ({ ...place, isGooglePlace: true }));
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch places');
    }
  }
);
export const fetchUserPlaces = createAsyncThunk(
  'places/fetchUserPlaces',
  async (_, { rejectWithValue }) => {
    try {
      // Create a query with the 'approved' filter
      const q = query(
        collection(db, 'places'),
        where('approved', '==', true)
      );
      
      const snapshot = await getDocs(q);
      const places = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        isGooglePlace: false
      }));
      return places;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load user places');
    }
  }
);

export const fetchMyPlaceDetails = createAsyncThunk(
  'places/fetchMyPlaceDetails',
  async (placeId, { rejectWithValue }) => {
    try {
      const docRef = doc(db, 'places', placeId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return rejectWithValue('Place not found');
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
        isGooglePlace: false
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load place details');
    }
  }
);

export const addNewPlace = createAsyncThunk(
  'places/addNewPlace',
  async (placeData, { rejectWithValue, getState }) => {
    try {
      const { user } = getState().auth;
      
      // Check if this is a Google Places result
      const isGooglePlace = placeData.address_components !== undefined;

      console.log("photo",placeData);
      
      
      // Transform Google Places data to match your schema
      const transformedData = isGooglePlace ? {
        name: placeData.name,
        location: placeData.formatted_address,
        // Extract coordinates properly
        coordinates: {
          lat: placeData.geometry.location.lat, // Ensure this is a number, not a function
          lng: placeData.geometry.location.lng  // Ensure this is a number, not a function
        },
        // Add default values for other fields
        website: '',
        categoryId: '', // You might want to set a default category
        rating: 0,
        isPopular: false,
        imageUrl: placeData.photos?placeData.photos[0].getUrl(): '',
        description: '',
        approved: false,
        contact: '',
        features: []
      } : {
        ...placeData,
        // Ensure coordinates is properly formatted for manual entries too
        coordinates: placeData.coordinates ? {
          lat: Number(placeData.coordinates.lat),
          lng: Number(placeData.coordinates.lng)
        } : null
      };

      // Prepare the Firebase document data
      const docData = {
        ...transformedData,
        createdBy: {
          uid: user.uid,
          name: user.displayName || 'Anonymous',
          imageUrl: user.imageUrl || '',
          approved: false,
        },
        isGooglePlace: isGooglePlace
      };

      // Make sure all values are serializable
      const serializableDocData = JSON.parse(JSON.stringify(docData));

      const docRef = await addDoc(collection(db, 'places'), serializableDocData);

      return {
        id: docRef.id,
        ...transformedData,
        createdAt: new Date().toISOString(),
        isGooglePlace: isGooglePlace,
        createdBy: {
          uid: user.uid,
          name: user.displayName || 'Anonymous',
          imageUrl: user.imageUrl || ''
        }
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const searchPlaces = createAsyncThunk(
  'places/searchPlaces',
  async (query, { rejectWithValue }) => {
    try {
      await googleMapsService.ensureGoogleMapsLoaded();

      return new Promise((resolve, reject) => {
        const service = new window.google.maps.places.PlacesService(
          document.createElement('div')
        );

        const request = {
          query,
          fields: ['name', 'geometry', 'formatted_address', 'place_id', 'photos']
        };

        service.textSearch(request, (results, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.OK) {
            resolve(results.map(place => ({
              id: place.place_id,
              name: place.name,
              address: place.formatted_address,
              location: {
                lat: place.geometry?.location?.lat(),
                lng: place.geometry?.location?.lng()
              },
              photos: place.photos,
              isGooglePlace: true,
              rating: place.rating,
              user_ratings_total: place.user_ratings_total
            })));
          } else {
            reject(new Error(`Places API error: ${status}`));
          }
        });
      });
    } catch (error) {
      return rejectWithValue(error.message || 'Search failed');
    }
  }
);

export const fetchPlaceDetails = createAsyncThunk(
  'places/fetchPlaceDetails',
  async (placeId, { rejectWithValue }) => {
    try {
      const placeDetails = await googleMapsService.getPlaceDetails(placeId);
      return {
        ...placeDetails,
        isGooglePlace: true
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch place details');
    }
  }
);

export const fetchPopularPlaces = createAsyncThunk(
  'places/fetchPopularPlaces',
  async ({ type, count = 12 }, { rejectWithValue }) => {
    try {
      const location = { lat: 40.7128, lng: -74.0060 };
      const radius = 50000;
      const results = await googleMapsService.getNearbyPlaces(location, radius, type);

      return results
        .filter(place => place.rating >= 4)
        .sort((a, b) => (b.user_ratings_total || 0) - (a.user_ratings_total || 0))
        .slice(0, count)
        .map(place => ({ ...place, isGooglePlace: true }));
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch popular places');
    }
  }
);

// Initial State
const initialState = {
  places: [],
  userPlaces: [],
  filteredPlaces: [],
  searchResults: [],
  popularPlaces: [],
  currentPlace: null,
  filters: {
    category: null,
    rating: null,
    price: null,
    location: null
  },
  isLoading: false,
  searchLoading: false,
  detailsLoading: false,
  popularLoading: false,
  error: null,
  favoritePlaceIds: [] // store place ids favorited by the user (local for now)
};

// Slice
const placesSlice = createSlice({
  name: 'places',
  initialState,
  reducers: {

    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.filteredPlaces = [...state.places, ...state.userPlaces].filter(place => {
        const { category, rating, price, location } = state.filters;

        if (category && !place.types?.includes(category)) return false;
        if (rating && (place.rating || 0) < rating) return false;
        if (price && place.price_level !== price) return false;
        if (location) {
          const addr = (place.formatted_address || place.vicinity || '').toLowerCase();
          if (!addr.includes(location.toLowerCase())) return false;
        }

        return true;
      });
    },
    clearFilters: (state) => {
      state.filters = {
        category: null,
        rating: null,
        price: null,
        location: null
      };
      state.filteredPlaces = [...state.places, ...state.userPlaces];
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    setSelectedPlace: (state, action) => {
      state.currentPlace = action.payload;
    },
    addPlaceLocally: (state, action) => {
      // If payload has isGooglePlace true, preserve id and isGooglePlace
      const tempPlace = {
        ...action.payload,
        id: action.payload.id || action.payload.place_id || `temp_${Date.now()}`,
        isGooglePlace: !!action.payload.isGooglePlace
      };
      state.userPlaces.push(tempPlace);
      state.filteredPlaces = [...state.places, ...state.userPlaces];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        state.favoritePlaceIds = action.payload;
      })
      // ...
      .addCase(addFavorite.fulfilled, (state, action) => {
        if (!state.favoritePlaceIds.includes(action.payload)) {
          state.favoritePlaceIds.push(action.payload);
        }
      })
      .addCase(removeFavorite.fulfilled, (state, action) => {
        state.favoritePlaceIds = state.favoritePlaceIds.filter(pid => pid !== action.payload);
      });
    builder
      .addCase(fetchPlaces.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPlaces.fulfilled, (state, action) => {
        state.isLoading = false;
        state.places = action.payload;
        state.filteredPlaces = [...state.places, ...state.userPlaces];
      })
      .addCase(fetchPlaces.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchUserPlaces.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchUserPlaces.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userPlaces = action.payload;
        state.filteredPlaces = [...state.places, ...state.userPlaces];
      })
      .addCase(fetchUserPlaces.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(addNewPlace.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addNewPlace.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userPlaces = state.userPlaces.filter(p => !p.id.startsWith('temp_'));
        state.userPlaces.push(action.payload);
        state.filteredPlaces = [...state.places, ...state.userPlaces];
        state.currentPlace = action.payload;
      })
      .addCase(addNewPlace.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.userPlaces = state.userPlaces.filter(p => !p.id.startsWith('temp_'));
        state.filteredPlaces = [...state.places, ...state.userPlaces];
      })

      .addCase(searchPlaces.pending, (state) => {
        state.searchLoading = true;
        state.error = null;
      })
      .addCase(searchPlaces.fulfilled, (state, action) => {
        state.searchLoading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchPlaces.rejected, (state, action) => {
        state.searchLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchPlaceDetails.pending, (state) => {
        state.detailsLoading = true;
        state.error = null;
      })
      .addCase(fetchPlaceDetails.fulfilled, (state, action) => {
        state.detailsLoading = false;
        state.currentPlace = action.payload;
      })
      .addCase(fetchPlaceDetails.rejected, (state, action) => {
        state.detailsLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchPopularPlaces.pending, (state) => {
        state.popularLoading = true;
        state.error = null;
      })
      .addCase(fetchPopularPlaces.fulfilled, (state, action) => {
        state.popularLoading = false;
        state.popularPlaces = action.payload;
      })
      .addCase(fetchPopularPlaces.rejected, (state, action) => {
        state.popularLoading = false;
        state.error = action.payload;
      }) 
      .addCase(fetchMyPlaceDetails.pending, (state) => {
        state.detailsLoading = true;
        state.error = null;
      })
      .addCase(fetchMyPlaceDetails.fulfilled, (state, action) => {
        state.detailsLoading = false;
        state.currentPlace = action.payload;
      })
      .addCase(fetchMyPlaceDetails.rejected, (state, action) => {
        state.detailsLoading = false;
        state.error = action.payload;
      });
  }
});

// Exports
export const {
  setFilters,
  clearFilters,
  clearSearchResults,
  setSelectedPlace,
  addPlaceLocally,
  favoritePlace,
  unfavoritePlace
} = placesSlice.actions;

export default placesSlice.reducer;
