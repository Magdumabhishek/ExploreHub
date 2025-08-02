import React, { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { FaUser, FaBookmark, FaHistory, FaCog, FaMapMarkerAlt, FaTimes, FaEdit, FaCamera, FaSignOutAlt, FaBook, FaHeart, FaStar } from 'react-icons/fa'
import { updateProfile, getCurrentUser, logout } from '../redux/slices/authSlice'
import { addFavorite, removeFavorite, fetchFavorites } from '../redux/slices/favoriteThunks';
import { toast } from 'react-toastify'
import MyStories from '../components/profile/MyStories'
import { googleMapsService } from '../services/googleMapsService';
import { isGooglePlaceId } from '../utils/placeUtils';

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Profile page error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="text-center py-8">
          <h2 className="text-xl font-bold mb-4">Something went wrong</h2>
          <button 
            onClick={() => this.setState({ hasError: false })} 
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const Profile = () => {
  // State management
  const [activeTab, setActiveTab] = useState('stories')

  // Get favorite places from Redux
  const { favoritePlaceIds, places, userPlaces } = useSelector(state => state.places);
  
  const allPlaces = [...places, ...userPlaces];
  const [fetchedGoogleFavorites, setFetchedGoogleFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const googlePlaceCacheRef = useRef({}); // Cache for fetched Google Place details

  // Compute favorite places already in Redux
  const favoritePlaces = allPlaces.filter(place => favoritePlaceIds.includes(place.id || place.place_id));
  // Find missing favorite IDs (not in allPlaces)
  const missingFavoriteIds = favoritePlaceIds.filter(fid => !allPlaces.some(p => (p.id || p.place_id) === fid));

  // Helper: fetch with timeout
  const fetchWithTimeout = (promise, ms) => {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
    ]);
  };

  // Helper: batch fetches
  async function batchFetch(ids, batchSize, fetchFn, onPartial) {
    let results = [];
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(async (id) => {
        try {
          const details = await fetchWithTimeout(fetchFn(id), 5000);
          return details ? { ...details, isGooglePlace: true, place_id: id } : null;
        } catch (err) {
          return null;
        }
      }));
      // Store in cache and update UI as we go
      batch.forEach((id, idx) => {
        if (batchResults[idx]) {
          googlePlaceCacheRef.current[id] = batchResults[idx];
        }
      });
      results = [
        ...results,
        ...batchResults.filter(Boolean)
      ];
      if (onPartial) onPartial([...Object.values(googlePlaceCacheRef.current)]);
    }
    return results;
  }

  // Fetch missing Google Places details when favorites tab is active, but cache results to avoid repeated API calls
  useEffect(() => {
    let isMounted = true;
    const fetchMissingFavorites = async () => {
      if (activeTab !== 'favorites' || missingFavoriteIds.length === 0) {
        setFetchedGoogleFavorites(Object.values(googlePlaceCacheRef.current));
        setFavoritesLoading(false);
        return;
      }
      setFavoritesLoading(true);
      const idsToFetch = missingFavoriteIds.filter(
        id => isGooglePlaceId(id) && !googlePlaceCacheRef.current[id]
      );
      // Fetch in batches of 3, show partial results as they arrive
      await batchFetch(
        idsToFetch,
        3,
        (id) => googleMapsService.getPlaceDetails(id),
        (partial) => {
          if (isMounted) setFetchedGoogleFavorites(partial);
        }
      );
      // Combine cached and newly fetched
      const allFetched = missingFavoriteIds
        .map(id => googlePlaceCacheRef.current[id])
        .filter(Boolean);
      if (isMounted) {
        setFetchedGoogleFavorites(allFetched);
        setFavoritesLoading(false);
      }
    };
    fetchMissingFavorites();
    return () => { isMounted = false; };
  }, [activeTab, missingFavoriteIds]);

  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    location: '',
    profilePicture: ''
  })
  const [isUploading, setIsUploading] = useState(false)
  const [localLoading, setLocalLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const fileInputRef = useRef(null)
  
  // Redux hooks
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useSelector(state => state.auth)
  
  // Fetch user data when component mounts
  useEffect(() => {
    const fetchData = async () => {
      setLocalLoading(true)
      setHasError(false)
      try {
        await dispatch(getCurrentUser()).unwrap()
      } catch (error) {
        console.error('Failed to fetch user data:', error)
        setHasError(true)
        if (!error.message?.includes('network') && !error.message?.includes('fetch')) {
          toast.error('Failed to load profile data. Please try again later.')
        }
      } finally {
        setLocalLoading(false)
      }
    }
    
    fetchData()
  }, [dispatch])
  
  // Load user data into form
  useEffect(() => {
    if (user && Object.keys(user).length > 0) {
      // Initialize form data with user info
      setFormData({
        name: user.name || user.displayName || '',
        bio: user.bio || '',
        location: user.location || '',
        profilePicture: user.avatar || user.photoURL || ''
      })
      // Fetch favorites from backend when user is available
      dispatch(fetchFavorites(user.uid));
    }
  }, [user, dispatch])
  
  // Handler functions
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }
  
  const handleSubmitProfile = (e) => {
    e.preventDefault()
    setIsUploading(true)
    
    // Validate form data
    if (!formData.name.trim()) {
      toast.error('Name is required')
      setIsUploading(false)
      return
    }
    
    // Prepare the data for update
    const profileData = {
      name: formData.name.trim(),
      bio: formData.bio.trim(),
      location: formData.location.trim(),
      avatar: formData.profilePicture
    }
    
    dispatch(updateProfile(profileData))
      .unwrap()
      .then(() => {
        setIsEditing(false)
        toast.success('Profile updated successfully')
      })
      .catch((error) => {
        console.error('Error updating profile:', error)
        toast.error(error?.message || 'Failed to update profile')
      })
      .finally(() => {
        setIsUploading(false)
      })
  }
  
  const handleProfilePictureClick = () => {
    fileInputRef.current.click()
  }
  
  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, GIF, WEBP)')
      return
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB')
      return
    }
    
    setIsUploading(true)
    
    try {
      // Create a local URL for the file
      const localUrl = URL.createObjectURL(file)
      
      // Update form data with the new profile picture
      setFormData(prev => ({
        ...prev,
        profilePicture: localUrl
      }))
      
      toast.success('Profile picture updated successfully')
    } catch (error) {
      console.error('Error handling profile picture:', error)
      toast.error('Failed to update profile picture')
    } finally {
      setIsUploading(false)
    }
  }
  
  const handleLogout = () => {
    dispatch(logout())
      .unwrap()
      .then(() => {
        navigate('/')
        toast.success('Logged out successfully')
      })
      .catch((error) => {
        toast.error(error?.message || 'Failed to logout')
      })
  }
  
  // Reset error state if user data changes
  useEffect(() => {
    if (user) {
      setHasError(false)
    }
  }, [user])

  // Add error handling for image loading
  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = 'https://via.placeholder.com/150';
  }

  // If we encounter a data loading error, show a friendly message
  if (hasError) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Something went wrong</h2>
        <p className="mb-4">We're having trouble loading your profile. Please try again.</p>
        <button
          onClick={() => {
            setHasError(false);
            dispatch(getCurrentUser());
          }}
          className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 transition-colors"
        >
          Reload Profile
        </button>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="container mx-auto px-4 py-8">
        {localLoading || authLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : !user ? (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">Please sign in to view your profile</h2>
            <button
              onClick={() => navigate('/login')}
              className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 transition-colors"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-6 text-center">
                <div className="relative inline-block mb-4">
                  <img 
                    src={user?.avatar || user?.photoURL || 'https://via.placeholder.com/150'} 
                    alt={user?.name || user?.displayName || 'User'} 
                    className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-md"
                    onClick={handleProfilePictureClick}
                    onError={handleImageError}
                  />
                  <button 
                    className="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full shadow-md hover:bg-primary-700 transition-colors"
                    onClick={handleProfilePictureClick}
                    aria-label="Change profile picture"
                  >
                    <FaCamera />
                  </button>
                </div>
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*"
                />
                
                <h2 className="text-xl font-bold">{user?.name || user?.displayName || 'User'}</h2>
                {user?.location && (
                  <div className="flex items-center justify-center text-gray-600 mt-1">
                    <FaMapMarkerAlt className="mr-1" />
                    <span>{user.location}</span>
                  </div>
                )}
                
                {user?.bio && !isEditing && (
                  <p className="text-gray-600 mt-3">{user.bio}</p>
                )}
                
                {!isEditing ? (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="mt-4 flex items-center justify-center gap-2 text-sm text-primary-600 hover:text-primary-700"
                  >
                    <FaEdit /> Edit Profile
                  </button>
                ) : (
                  <form onSubmit={handleSubmitProfile} className="mt-4">
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        required
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bio
                      </label>
                      <textarea
                        name="bio"
                        value={formData.bio}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        rows="3"
                      ></textarea>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        type="submit"
                        className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition-colors"
                        disabled={isUploading}
                      >
                        Save
                      </button>
                      <button 
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 transition-colors"
                        disabled={isUploading}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
                
                <div className="mt-6">
                  <ul className="space-y-2">
                    <li>
                      <button 
                        onClick={() => setActiveTab('favorites')}
                        className={`w-full flex items-center px-3 py-2 rounded-md ${activeTab === 'favorites' ? 'bg-pink-100 text-pink-600' : 'text-gray-700 hover:bg-gray-100'}`}
                      >
                        <FaHeart className="mr-3" />
                        Favorites
                      </button>
                    </li>
                    <li>
                      <button 
                        onClick={() => setActiveTab('stories')}
                        className={`w-full flex items-center px-3 py-2 rounded-md ${activeTab === 'stories' ? 'bg-primary-100 text-primary-600' : 'text-gray-700 hover:bg-gray-100'}`}
                      >
                        <FaBook className="mr-3" />
                        My Stories
                      </button>
                    </li>
                    
                    <li>
                      <button 
                        onClick={() => setActiveTab('settings')}
                        className={`w-full flex items-center px-3 py-2 rounded-md ${activeTab === 'settings' ? 'bg-primary-100 text-primary-600' : 'text-gray-700 hover:bg-gray-100'}`}
                      >
                        <FaCog className="mr-3" />
                        Account Settings
                      </button>
                    </li>
                    <li>
                      <button 
                        onClick={handleLogout}
                        className="w-full flex items-center px-3 py-2 rounded-md text-red-600 hover:bg-red-50"
                      >
                        <FaSignOutAlt className="mr-3" />
                        Logout
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            
            {/* Main Content */}
            <div className="md:col-span-3">
              <div className="bg-white rounded-lg shadow-md p-6">
                {/* Favorites */}
                {activeTab === 'favorites' && (
                  <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center"><FaHeart className="mr-2 text-pink-500" />My Favorites</h2>
                    {(favoritePlaces.length === 0 && fetchedGoogleFavorites.length === 0 && !favoritesLoading) ? (
                      <div className="text-gray-500 py-8 text-center">No favorite places yet.</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {favoritePlaces.filter(Boolean).map(place => (
                            <Link
                              key={place.id || place.place_id}
                              to={place.isGooglePlace ? `/place/google/${place.place_id}` : `/myplace/${place.id}`}
                              className="relative rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-shadow cursor-pointer block"
                              tabIndex={0}
                            >
                              <div className="relative h-48">
                                <img 
                                  src={place.imageUrl || (place.photos?.[0]?.getUrl?.() || '/placeholder-image.jpg')} 
                                  alt={place.name || 'Favorite Place'}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  loading="lazy"
                                  onError={e => { e.target.src = '/placeholder-image.jpg'; }}
                                />
                                <button
                                  className="absolute top-3 right-3 p-2 bg-white rounded-full transition-colors text-pink-500 hover:bg-pink-100 hover:text-red-600"
                                  aria-label="Remove from favorites"
                                  onClick={e => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (!user) {
                                      alert('Please sign in to manage favorites.');
                                      return;
                                    }
                                    dispatch(removeFavorite({ uid: user.uid, placeId: place.id || place.place_id }));
                                  }}
                                >
                                  <FaHeart fill="#ef4444" />
                                </button>
                              </div>
                              <div className="p-4">
                                <h3 className="text-lg font-bold mb-1">{place.name || 'Unknown Place'}</h3>
                                <p className="text-gray-600 text-sm mb-2 flex items-center">
                                  <FaMapMarkerAlt className="mr-1 text-gray-400" />
                                  {place.formatted_address || place.location || place.vicinity || 'Unknown address'}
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
                          {fetchedGoogleFavorites.filter(Boolean).map(place => (
                            <Link
                              key={place.place_id}
                              to={`/place/google/${place.place_id}`}
                              className="relative rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-shadow cursor-pointer block"
                              tabIndex={0}
                            >
                              <div className="relative h-48">
                                <img 
                                  src={place.imageUrl || (place.photos?.[0]?.getUrl?.() || '/placeholder-image.jpg')} 
                                  alt={place.name || 'Favorite Place'}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  loading="lazy"
                                  onError={e => { e.target.src = '/placeholder-image.jpg'; }}
                                />
                                <button
                                  className="absolute top-3 right-3 p-2 bg-white rounded-full transition-colors text-pink-500 hover:bg-pink-100 hover:text-red-600"
                                  aria-label="Remove from favorites"
                                  onClick={e => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (!user) {
                                      alert('Please sign in to manage favorites.');
                                      return;
                                    }
                                    dispatch(removeFavorite({ uid: user.uid, placeId: place.place_id }));
                                  }}
                                >
                                  <FaHeart fill="#ef4444" />
                                </button>
                              </div>
                              <div className="p-4">
                                <h3 className="text-lg font-bold mb-1">{place.name || 'Unknown Place'}</h3>
                                <p className="text-gray-600 text-sm mb-2 flex items-center">
                                  <FaMapMarkerAlt className="mr-1 text-gray-400" />
                                  {place.formatted_address || place.location || place.vicinity || 'Unknown address'}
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
                      </>
                    )}
                  </div>
                )}

                {/* My Stories */}
                {activeTab === 'stories' && (
                  <ErrorBoundary>
                    <MyStories />
                  </ErrorBoundary>
                )}

                {/* Account Settings */}
                {activeTab === 'settings' && (
                  <div>
                    <h2 className="text-xl font-bold mb-4">Account Settings</h2>
                    <div className="space-y-4">
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <h3 className="font-medium mb-2">Email Address</h3>
                        <p className="text-gray-600">{user?.email || 'No email available'}</p>
                        {user?.emailVerified ? (
                          <span className="inline-block mt-1 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Verified</span>
                        ) : (
                          <button className="inline-block mt-1 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded hover:bg-yellow-200">
                            Verify Email
                          </button>
                        )}
                      </div>
                      
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <h3 className="font-medium mb-2">Password</h3>
                        <button className="text-primary-600 hover:text-primary-700">
                          Change Password
                        </button>
                      </div>
                      
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <h3 className="font-medium mb-2">Notifications</h3>
                        <div className="flex items-center">
                          <input 
                            type="checkbox" 
                            id="emailNotifications" 
                            className="mr-2"
                            defaultChecked
                          />
                          <label htmlFor="emailNotifications">
                            Receive email notifications
                          </label>
                        </div>
                      </div>
                      
                      <div className="p-4 border border-gray-200 rounded-lg">
                        <h3 className="font-medium mb-2">Delete Account</h3>
                        <p className="text-sm text-gray-600 mb-2">
                          Once you delete your account, there is no going back. Please be certain.
                        </p>
                        <button className="text-red-600 hover:text-red-700">
                          Delete My Account
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  )
}

export default Profile