import { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addFavorite, removeFavorite, fetchFavorites } from '../redux/slices/favoriteThunks';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { 
  fetchPlaces, 
  fetchUserPlaces, 
  searchPlaces, 
} from '../redux/slices/placesSlice';
   
import {fetchCategories} from '../redux/slices/categorySlice'
import { 
  FaMapMarkerAlt, 
  FaStar, 
  FaTimes, 
  FaSearch, 
  FaHeart, 
  FaArrowRight,
  FaPlus 
} from 'react-icons/fa';
import SearchResultCard from '../components/search/SearchResultCard';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { googleMapsService } from '../services/googleMapsService';
import AddPlace from '../components/places/AddPlace';

const Explore = () => {
  const { user } = useSelector(state => state.auth);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [autocomplete, setAutocomplete] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [showAddPlace, setShowAddPlace] = useState(false);
  const searchInputRef = useRef(null);
  const [autocompleteRef, setAutocompleteRef] = useState(null)

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  
  const { 
    places, 
    userPlaces,
    searchResults,
    isLoading, 
    searchLoading,
    favoritePlaceIds
  } = useSelector(state => state.places);

  const {categories} = useSelector(state =>state.categories)

  // Get URL parameters
  const searchParams = new URLSearchParams(location.search);
  const categoryId = searchParams.get('categoryId');
  const searchParam = searchParams.get('search');

  // Get category name from ID
  const category = categories.find(cat => cat.id === categoryId)?.name || null; // already correct, just ensuring consistency.

  // Initialize Google Maps Autocomplete
  useEffect(() => {
    if (!searchInputRef.current) return;
    
    function initAutocomplete() {
      try {
        const autocomplete = new window.google.maps.places.Autocomplete(searchInputRef.current, {
          types: ['geocode', 'establishment'],
          fields: ['place_id', 'geometry', 'name', 'formatted_address']
        });
        
        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          
          if (!place.geometry) {
            console.warn("No geometry found for selected place");
            return;
          }
          
          setSearchQuery(place.name);
          
          const searchParams = new URLSearchParams(location.search);
          searchParams.set('search', place.name);
          searchParams.set('location', place.formatted_address);
          searchParams.set('lat', place.geometry.location.lat());
          searchParams.set('lng', place.geometry.location.lng());
          
          navigate(`${location.pathname}?${searchParams.toString()}`);
          
          setSelectedPlace({
            id: place.place_id,
            name: place.name,
            location: place.formatted_address,
            coordinates: {
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng()
            }
          });
        });
        
        setAutocompleteRef(autocomplete);
      } catch (error) {
        console.error('Failed to initialize Google Places Autocomplete:', error);
      }
    }
    
    initAutocomplete();
    
    return () => {
      if (autocompleteRef) {
        window.google.maps.event.clearInstanceListeners(autocompleteRef);
      }
    };
  }, [searchInputRef, navigate, location.pathname]);

  // Fetch data on mount
  useEffect(() => {
    dispatch(fetchPlaces());
    dispatch(fetchUserPlaces());
    dispatch(fetchCategories());
    
    if (user && user.uid) {
      dispatch(fetchFavorites(user.uid));
    }

    if (searchParam) {
      setSearchQuery(searchParam);
      setIsSearching(true);
      dispatch(searchPlaces(searchParam));
    }
  }, [dispatch, location.search, user]);

  const handlePlaceSelect = (place) => {
    const placeName = place.name || place.formatted_address;
    setSearchQuery(placeName);
    setIsSearching(true);
    
    const newSearchParams = new URLSearchParams(location.search);
    newSearchParams.set('search', placeName);
    navigate(`${location.pathname}?${newSearchParams.toString()}`);
    
    dispatch(searchPlaces(placeName));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    const newSearchParams = new URLSearchParams(location.search);
    newSearchParams.set('search', searchQuery);
    navigate(`${location.pathname}?${newSearchParams.toString()}`);
    
    dispatch(searchPlaces(searchQuery));
  };
  
  const handleClearSearch = () => {
    setSearchQuery('');
    setIsSearching(false);
    
    const newSearchParams = new URLSearchParams(location.search);
    newSearchParams.delete('search');
    navigate(`${location.pathname}?${newSearchParams.toString()}`);
  };
  
  // Combine and filter places
  const allPlaces = [...places, ...userPlaces];
  const filteredPlaces = categoryId 
    ? allPlaces.filter(place => place.categoryId === categoryId)
    : allPlaces;
  
  const displayPlaces = isSearching ? searchResults : filteredPlaces;

  // --- FIX: Add favorited search result places to Redux state if missing ---
  const handleFavoriteFromSearch = (place) => {
    if (!user) {
      alert('Please sign in to favorite places.');
      return;
    }
    const placeId = place.id || place.place_id;
    if (favoritePlaceIds.includes(placeId)) {
      dispatch(removeFavorite({ uid: user.uid, placeId }));
    } else {
      // If place is not already in local places/userPlaces, add it to Redux
      const existsLocally = allPlaces.some(p => (p.id || p.place_id) === placeId);
      if (!existsLocally) {
        // Add to userPlaces as a Google Place (not persisted in Firestore, but enough for Profile view)
        dispatch({
          type: 'places/addPlaceLocally',
          payload: {
            ...place,
            id: placeId,
            isGooglePlace: true,
          }
        });
      }
      dispatch(addFavorite({ uid: user.uid, placeId }));
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Explore Places</h1>
        <button
          onClick={() => setShowAddPlace(true)}
          className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          <FaPlus className="mr-2" />
          Add Place
        </button>
      </div>

      {/* Search Section with Category Filter */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1">
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search places..."
            className="w-full px-4 py-3 pl-12 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
          {searchQuery && (
            <button
              onClick={handleClearSearch}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <FaTimes />
            </button>
          )}
        </div>
        {/* Category Dropdown */}
        <div className="w-full md:w-64">
          <select
            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={categoryId || ''}
            onChange={e => {
              const newCategoryId = e.target.value;
              const newSearchParams = new URLSearchParams(location.search);
              if (newCategoryId) {
                newSearchParams.set('categoryId', newCategoryId);
              } else {
                newSearchParams.delete('categoryId');
              }
              navigate(`${location.pathname}?${newSearchParams.toString()}`);
            }}
          >
            <option value="">All Categories</option>
            {categories && categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Filter */}
      {category && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-2">Category: {category}</h2>
          <button 
            onClick={() => navigate(location.pathname)}
            className="text-blue-500 hover:underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Places Grid */}
      <div className="mb-8">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : isSearching ? (
          <div>
            <h2 className="text-2xl font-bold mb-4">Search Results</h2>
            
            {searchLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <h3 className="text-xl font-semibold mb-2">No results found</h3>
                <p className="text-gray-600 mb-4">Try adjusting your search</p>
                <button
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                  onClick={handleClearSearch}
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {searchResults.map(place => (
                  <SearchResultCard
                    key={place.id || place.place_id}
                    place={place}
                    onFavoriteToggle={handleFavoriteFromSearch}
                    favorites={favoritePlaceIds.map(pid => ({ id: pid }))}
                    onClick={() => navigate(place.isGooglePlace ? `/place/google/${place.place_id}` : `/myplace/${place.id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h2 className="text-2xl font-bold mb-4">All Places</h2>
            {filteredPlaces.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <h3 className="text-xl font-semibold mb-2">No places found</h3>
                <p className="text-gray-600 mb-4">
                  {categoryId ? 'No places in this category' : 'No places available yet'}
                </p>
                <button
                  onClick={() => setShowAddPlace(true)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add New Place
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPlaces.map(place => (
                  <Link
                    key={place.id || place.place_id}
                    to={place.isGooglePlace ? `/place/google/${place.place_id}` : `/myplace/${place.id}`}
                    className="relative rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-shadow cursor-pointer block"
                    tabIndex={0}
                  >
                    <div className="relative h-48">
                      <img 
                        src={place.imageUrl || (place.photos?.[0]?.getUrl?.() || '/placeholder-image.jpg')} 
                        alt={place.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.jpg';
                        }}
                      />
                      <button 
                        className={`absolute top-3 right-3 p-2 bg-white rounded-full transition-colors ${favoritePlaceIds.includes(place.id || place.place_id) ? 'text-red-500 bg-red-100 hover:bg-red-600 hover:text-white' : 'text-gray-700 hover:bg-red-500 hover:text-white'}`}
                        aria-label={favoritePlaceIds.includes(place.id || place.place_id) ? 'Unfavorite' : 'Favorite'}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (!user) {
                            alert('Please sign in to favorite places.');
                            return;
                          }
                          if (favoritePlaceIds.includes(place.id || place.place_id)) {
                            dispatch(removeFavorite({ uid: user.uid, placeId: place.id || place.place_id }));
                          } else {
                            dispatch(addFavorite({ uid: user.uid, placeId: place.id || place.place_id }));
                          }
                        }}
                      >
                        <FaHeart fill={favoritePlaceIds.includes(place.id || place.place_id) ? '#ef4444' : 'none'} />
                      </button>
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-bold mb-1">{place.name}</h3>
                      <p className="text-gray-600 text-sm mb-2 flex items-center">
                        <FaMapMarkerAlt className="mr-1 text-gray-400" />
                        {place.formatted_address || place.location || place.vicinity}
                      </p>
                      {(place.rating || place.rating === 0) && (
                        <div className="flex items-center">
                          <div className="flex text-yellow-400 mr-1">
                            <FaStar />
                          </div>
                          <span className="font-medium">{place.rating}</span>
                          <span className="text-gray-500 ml-1">({place.user_ratings_total || place.reviews || 0} reviews)</span>
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Place Modal */}
      {showAddPlace && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <AddPlace 
            onClose={() => {
              setShowAddPlace(false);
              setSelectedPlace(null);
            }} 
            initialLocation={selectedPlace?.coordinates}
          />
        </div>
      )}
    </div>
  );
};

export default function ExploreWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <Explore />
    </ErrorBoundary>
  );
}