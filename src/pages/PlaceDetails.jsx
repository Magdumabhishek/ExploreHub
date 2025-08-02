import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { 
  Box, 
  Typography, 
  Button, 
  IconButton, 
  Paper, 
  Divider, 
  Tabs, 
  Tab, 
  CircularProgress, 
  Chip,
  Grid,
  Card,
  CardContent,
  CardMedia,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Rating,
  Collapse
} from '@mui/material'
import { 
  FaArrowLeft, 
  FaDirections, 
  FaMapMarkerAlt, 
  FaStar, 
  FaRegStar, 
  FaBookmark, 
  FaShare, 
  FaStreetView,
  FaPhone,
  FaGlobe,
  FaClock,
  FaUtensils,
  FaHotel,
  FaShoppingBag,
  FaTicketAlt,
  FaWalking,
  FaBicycle,
  FaCar,
  FaBus,
  FaInfoCircle,
  FaChevronDown,
  FaChevronUp,
  FaHeart,
  FaRegHeart,
  FaCamera,
  FaComments
} from 'react-icons/fa'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import { fetchPlaceDetails } from '../redux/slices/placesSlice'

import StreetView from '../components/maps/StreetView'
import MapView from '../components/maps/MapView'
import GoogleReviews from '../components/maps/GoogleReviews'
import { googleMapsService } from '../services/googleMapsService'

import ReviewForm from '../components/reviews/ReviewForm';
import ReviewList from '../components/reviews/ReviewList';

const PlaceDetails = () => {
  console.log('PLACE DETAILS COMPONENT MOUNTED');
  const { placeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const { currentPlace, isLoading } = useSelector(state => state.places)
  const { reviews } = useSelector(state => state.reviews)
  const { liveUpdates } = useSelector(state => state.chat)
  
  const [activeTab, setActiveTab] = useState('overview')
  const [googlePlaceId, setGooglePlaceId] = useState(null)
  const [googlePlaceDetails, setGooglePlaceDetails] = useState(null)
  const [loadingGoogleDetails, setLoadingGoogleDetails] = useState(false)
  const [showStreetView, setShowStreetView] = useState(false)
  const [isGooglePlace, setIsGooglePlace] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)
  const [showAllPhotos, setShowAllPhotos] = useState(false)
  const [showAllHours, setShowAllHours] = useState(false)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [selectedTravelMode, setSelectedTravelMode] = useState('DRIVING')
  const [nearbyPlaces, setNearbyPlaces] = useState({})
  const [loadingNearby, setLoadingNearby] = useState(false)
  const [nearbyCategory, setNearbyCategory] = useState('restaurant')
  
  const mapRef = useRef(null)

  // Check if this is a Google Place ID
  useEffect(() => {
    // Google Place IDs typically start with "ChI" and are longer than our internal IDs
    if (placeId && placeId.startsWith('ChI')) {
      setGooglePlaceId(placeId);
      setIsGooglePlace(true);
    }
  }, [placeId]);
  
  // Fetch place details from our Redux store or from Google
  useEffect(() => {
    if (placeId) {
      if (isGooglePlace) {
        // For Google Place IDs, fetch directly from Google API
        fetchGooglePlaceDetails(placeId);
      } else {
        // For internal IDs, use Redux
        dispatch(fetchPlaceDetails(placeId));
        dispatch(fetchReviews(placeId));
        dispatch(fetchLiveUpdates(placeId));
      }
    }
  }, [dispatch, placeId, isGooglePlace]);
  
  // Fetch Google Place details
  const fetchGooglePlaceDetails = async (googlePlaceId) => {
    try {
      setLoadingGoogleDetails(true);
      const details = await googleMapsService.getPlaceDetails(googlePlaceId);
      setGooglePlaceDetails(details);
      setLoadingGoogleDetails(false);
    } catch (error) {
      console.error('Error fetching Google Place details:', error);
      setLoadingGoogleDetails(false);
    }
  };
  
  // Try to find the Google Place ID for this location
  useEffect(() => {
    const findGooglePlaceId = async () => {
      if (!currentPlace || isGooglePlace) return;
      
      try {
        setLoadingGoogleDetails(true);
        
        // First, try to find the place by name and location
        const searchQuery = `${currentPlace.name} ${currentPlace.location}`;
        const places = await googleMapsService.searchNearbyPlaces(searchQuery);
        
        if (places && places.length > 0) {
          // Use the first result as the most relevant
          setGooglePlaceId(places[0].place_id);
          
          // Get detailed information about the place
          const details = await googleMapsService.getPlaceDetails(places[0].place_id);
          setGooglePlaceDetails(details);
        }
        
        setLoadingGoogleDetails(false);
      } catch (error) {
        console.error('Error finding Google Place ID:', error);
        setLoadingGoogleDetails(false);
      }
    };
    
    findGooglePlaceId();
  }, [currentPlace, isGooglePlace]);
  
  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };
  
  // Toggle street view
  const toggleStreetView = () => {
    setShowStreetView(!showStreetView);
  };
  
  // Go back to previous page
  const handleGoBack = () => {
    navigate(-1);
  };
  
  // Get place coordinates
  const getPlaceCoordinates = () => {
    if (isGooglePlace && googlePlaceDetails && googlePlaceDetails.geometry) {
      return {
        lat: googlePlaceDetails.geometry.location.lat(),
        lng: googlePlaceDetails.geometry.location.lng()
      };
    } else if (currentPlace && currentPlace.coordinates) {
      return currentPlace.coordinates;
    }
    return null;
  };
  
  // Navigate to directions page with this place as destination
  const getDirections = () => {
    const placeName = getPlaceName();
    const placeLocation = getPlaceLocation();
    const coordinates = getPlaceCoordinates();
    
    // If we have coordinates, use them for more precise directions
    if (coordinates) {
      navigate(`/directions?destination=${encodeURIComponent(`${coordinates.lat},${coordinates.lng}`)}&destinationName=${encodeURIComponent(placeName)}&travelMode=${selectedTravelMode}`);
    } else {
      // Otherwise use the address or name
      const destination = placeLocation || placeName;
      navigate(`/directions?destination=${encodeURIComponent(destination)}&travelMode=${selectedTravelMode}`);
    }
  };

  // Toggle favorite status
  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    
    // In a real app, you would save this to user preferences
    // For example: dispatch(toggleFavoritePlace(placeId));
  };
  
  // Fetch nearby places
  useEffect(() => {
    const fetchNearbyPlaces = async () => {
      const coordinates = getPlaceCoordinates();
      if (!coordinates) return;
      
      try {
        setLoadingNearby(true);
        
        // Fetch different types of nearby places
        const [restaurants, hotels, attractions, shopping] = await Promise.all([
          googleMapsService.searchNearbyPlaces('restaurant', coordinates, 1000),
          googleMapsService.searchNearbyPlaces('lodging', coordinates, 1000),
          googleMapsService.searchNearbyPlaces('tourist_attraction', coordinates, 1500),
          googleMapsService.searchNearbyPlaces('shopping_mall', coordinates, 1000)
        ]);
        
        setNearbyPlaces({
          restaurants: restaurants || [],
          hotels: hotels || [],
          attractions: attractions || [],
          shopping: shopping || []
        });
        
        setLoadingNearby(false);
      } catch (error) {
        console.error('Error fetching nearby places:', error);
        setLoadingNearby(false);
      }
    };
    
    if (activeTab === 'nearby') {
      fetchNearbyPlaces();
    }
  }, [activeTab]);
  
  // Handle travel mode change
  const handleTravelModeChange = (mode) => {
    setSelectedTravelMode(mode);
  };
  
  // Toggle show all photos
  const toggleShowAllPhotos = () => {
    setShowAllPhotos(!showAllPhotos);
  };
  
  // Toggle show all hours
  const toggleShowAllHours = () => {
    setShowAllHours(!showAllHours);
  };
  
  // Toggle show all reviews
  const toggleShowAllReviews = () => {
    setShowAllReviews(!showAllReviews);
  };
  
  // Loading state
  if ((isLoading && !isGooglePlace) || (loadingGoogleDetails && isGooglePlace)) {
    return (
      <Box className="flex items-center justify-center py-16">
        <CircularProgress />
      </Box>
    );
  }
  
  // Error state - no place found
  if (!currentPlace && !googlePlaceDetails) {
    return (
      <Box className="py-16 text-center">
        <Typography variant="h5" gutterBottom>
          Place not found
        </Typography>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleGoBack}
          startIcon={<FaArrowLeft />}
        >
          Go Back
        </Button>
      </Box>
    );
  }
  
  // Determine which place data to use
  const placeData = isGooglePlace ? googlePlaceDetails : currentPlace;
  
  const renderStars = (rating) => {
    const stars = []
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) {
        stars.push(<FaStar key={i} className="text-yellow-400" />)
      } else {
        stars.push(<FaRegStar key={i} className="text-yellow-400" />)
      }
    }
    return stars
  }
  
  // Get photos from Google Place or fallback to current place
  const getPhotos = () => {
    if (isGooglePlace && googlePlaceDetails && googlePlaceDetails.photos) {
      return googlePlaceDetails.photos.map(photo => photo.getUrl({ maxWidth: 1200, maxHeight: 800 }));
    } else if (currentPlace && currentPlace.images) {
      return currentPlace.images;
    } else {
      // Fallback image
      return ['https://source.unsplash.com/1200x800/?travel,destination'];
    }
  };
  
  // Get place name
  const getPlaceName = () => {
    if (isGooglePlace && googlePlaceDetails) {
      return googlePlaceDetails.name;
    } else if (currentPlace) {
      return currentPlace.name;
    }
    return 'Unknown Place';
  };
  
  // Get place location
  const getPlaceLocation = () => {
    if (isGooglePlace && googlePlaceDetails) {
      return googlePlaceDetails.formatted_address;
    } else if (currentPlace) {
      return currentPlace.location;
    }
    return '';
  };
  
  // Get place rating
  const getPlaceRating = () => {
    if (isGooglePlace && googlePlaceDetails && googlePlaceDetails.rating) {
      return googlePlaceDetails.rating;
    } else if (currentPlace && currentPlace.rating) {
      return currentPlace.rating;
    }
    return 0;
  };
  
  // Get place reviews count
  const getPlaceReviewsCount = () => {
    if (isGooglePlace && googlePlaceDetails && googlePlaceDetails.user_ratings_total) {
      return googlePlaceDetails.user_ratings_total;
    } else if (currentPlace && currentPlace.reviews) {
      return currentPlace.reviews;
    }
    return 0;
  };
  
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back button */}
      <Button 
        variant="outlined" 
        startIcon={<FaArrowLeft />} 
        onClick={handleGoBack}
        className="mb-6"
      >
        Back
      </Button>
      
      {/* Main content */}
      <Paper className="rounded-xl shadow-md overflow-hidden mb-6">
        {/* Photos Gallery */}
        <Box className="relative">
          <Swiper
            modules={[Navigation, Pagination]}
            navigation
            pagination={{ clickable: true }}
            className="h-96"
          >
            {getPhotos().map((photo, index) => (
              <SwiperSlide key={index}>
                <img 
                  src={photo} 
                  alt={`${getPlaceName()} - Photo ${index + 1}`} 
                  className="w-full h-full object-cover"
                />
              </SwiperSlide>
            ))}
          </Swiper>
          
          <Box className="absolute top-4 right-4 flex space-x-2">
            <IconButton 
              className="bg-white shadow-md hover:bg-gray-100"
              onClick={toggleFavorite}
            >
              {isFavorite ? (
                <FaHeart className="text-red-500" />
              ) : (
                <FaRegHeart className="text-primary-600" />
              )}
            </IconButton>
            <IconButton className="bg-white shadow-md hover:bg-gray-100">
              <FaShare className="text-primary-600" />
            </IconButton>
            <IconButton 
              className="bg-white shadow-md hover:bg-gray-100"
              onClick={toggleShowAllPhotos}
            >
              <FaCamera className="text-primary-600" />
            </IconButton>
          </Box>
        </Box>
        
        <Box className="p-6">
          <Box className="flex items-center text-sm text-gray-500 mb-2">
            <FaMapMarkerAlt className="mr-1" />
            <Typography variant="body2">{getPlaceLocation()}</Typography>
          </Box>
          
          <Typography variant="h4" className="font-bold mb-3">
            {getPlaceName()}
          </Typography>
          
          <Box className="flex items-center mb-4">
            <Box className="flex mr-2">
              <Rating 
                value={getPlaceRating()} 
                precision={0.5} 
                readOnly 
                size="medium"
              />
            </Box>
            <Typography variant="body1" fontWeight="medium">
              {getPlaceRating()}
            </Typography>
            <Typography variant="body2" color="textSecondary" className="ml-1">
              ({getPlaceReviewsCount()} reviews)
            </Typography>
            <span className="mx-2">•</span>
            <Typography variant="body2" color="textSecondary">
              {currentPlace ? currentPlace.category : ''}
            </Typography>
            <span className="mx-2">•</span>
            <Typography variant="body1" fontWeight="medium">
              {currentPlace ? currentPlace.price : ''}
            </Typography>
          </Box>

          {/* User Reviews Section */}
          <Box className="my-6">
            <div style={{ background: 'yellow', padding: 10, marginBottom: 10 }}>REVIEW DEBUG TEST</div>
            {console.log('Rendering review section:', { isGooglePlace, currentPlace })}
            {/* DEBUG: Force render review form and list for all places */}
            <ReviewForm placeId={currentPlace?.id || 'debug'} />
            <ReviewList placeId={currentPlace?.id || 'debug'} />
          </Box>
          
          <Box className="flex flex-wrap gap-2 mb-4">
            <Button 
              variant="contained" 
              color="primary" 
              startIcon={<FaDirections />}
              onClick={getDirections}
            >
              Get Directions
            </Button>
            
            <Button 
              variant="outlined" 
              color="primary" 
              startIcon={<FaStreetView />}
              onClick={toggleStreetView}
            >
              Street View
            </Button>
            
            <Box className="flex items-center gap-1 ml-2">
              <IconButton 
                color={selectedTravelMode === 'DRIVING' ? 'primary' : 'default'}
                size="small"
                onClick={() => handleTravelModeChange('DRIVING')}
                title="Driving"
              >
                <FaCar />
              </IconButton>
              <IconButton 
                color={selectedTravelMode === 'WALKING' ? 'primary' : 'default'}
                size="small"
                onClick={() => handleTravelModeChange('WALKING')}
                title="Walking"
              >
                <FaWalking />
              </IconButton>
              <IconButton 
                color={selectedTravelMode === 'BICYCLING' ? 'primary' : 'default'}
                size="small"
                onClick={() => handleTravelModeChange('BICYCLING')}
                title="Bicycling"
              >
                <FaBicycle />
              </IconButton>
              <IconButton 
                color={selectedTravelMode === 'TRANSIT' ? 'primary' : 'default'}
                size="small"
                onClick={() => handleTravelModeChange('TRANSIT')}
                title="Transit"
              >
                <FaBus />
              </IconButton>
            </Box>
          </Box>
          
          <Divider className="mb-4" />
          
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange} 
            variant="scrollable" 
            scrollButtons="auto"
            className="border-b border-gray-200"
          >
            <Tab label="Overview" value="overview" />
            <Tab label="Reviews" value="reviews" />
            <Tab label="Details" value="details" />
            <Tab label="Live Updates" value="updates" />
            <Tab label="Nearby" value="nearby" />
          </Tabs>
        </Box>
      </Paper>
      
      {/* Street View Modal (conditionally rendered) */}
      {showStreetView && (
        <Paper className="rounded-xl shadow-md overflow-hidden mb-6">
          <Box className="p-4 border-b">
            <Box className="flex justify-between items-center">
              <Typography variant="h6" className="font-bold">
                Street View
              </Typography>
              <Button 
                variant="outlined" 
                size="small" 
                onClick={toggleStreetView}
              >
                Close
              </Button>
            </Box>
          </Box>
          
          <Box className="p-4">
            <StreetView 
              coordinates={getPlaceCoordinates()}
              height="400px"
            />
          </Box>
        </Paper>
      )}
      
      {/* All Photos Modal */}
      {showAllPhotos && (
        <Paper className="rounded-xl shadow-md overflow-hidden mb-6">
          <Box className="p-4 border-b">
            <Box className="flex justify-between items-center">
              <Typography variant="h6" className="font-bold">
                All Photos
              </Typography>
              <Button 
                variant="outlined" 
                size="small" 
                onClick={toggleShowAllPhotos}
              >
                Close
              </Button>
            </Box>
          </Box>
          
          <Box className="p-4">
            <Grid container spacing={2}>
              {getPhotos().map((photo, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <img 
                    src={photo} 
                    alt={`${getPlaceName()} - Photo ${index + 1}`} 
                    className="w-full h-64 object-cover rounded-lg"
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        </Paper>
      )}
      
      {/* Tab Content */}
      <Paper className="rounded-xl shadow-md overflow-hidden p-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              About {getPlaceName()}
            </Typography>
            
            <Typography variant="body1" className="mb-6">
              {currentPlace ? currentPlace.description : 
                googlePlaceDetails ? googlePlaceDetails.editorial_summary?.overview : 
                'No description available.'}
            </Typography>
            
            {/* Quick Information */}
            <Grid container spacing={4} className="mb-6">
              {/* Contact Info */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" className="font-bold mb-3">
                      Contact Information
                    </Typography>
                    
                    <List dense disablePadding>
                      {googlePlaceDetails?.formatted_phone_number && (
                        <ListItem disablePadding className="mb-2">
                          <ListItemIcon className="min-w-0 mr-2">
                            <FaPhone size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={googlePlaceDetails.formatted_phone_number}
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      )}
                      
                      {googlePlaceDetails?.website && (
                        <ListItem disablePadding className="mb-2">
                          <ListItemIcon className="min-w-0 mr-2">
                            <FaGlobe size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={
                              <a 
                                href={googlePlaceDetails.website} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {googlePlaceDetails.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                              </a>
                            }
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      )}
                      
                      <ListItem disablePadding>
                        <ListItemIcon className="min-w-0 mr-2">
                          <FaMapMarkerAlt size={16} />
                        </ListItemIcon>
                        <ListItemText 
                          primary={getPlaceLocation()}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItem>
                    </List>
                  </CardContent>
                </Card>
              </Grid>
              
              {/* Hours */}
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Box className="flex justify-between items-center mb-3">
                      <Typography variant="h6" className="font-bold">
                        Hours of Operation
                      </Typography>
                      {googlePlaceDetails?.opening_hours?.weekday_text && (
                        <Button 
                          size="small" 
                          endIcon={showAllHours ? <FaChevronUp /> : <FaChevronDown />}
                          onClick={toggleShowAllHours}
                        >
                          {showAllHours ? 'Less' : 'More'}
                        </Button>
                      )}
                    </Box>
                    
                    {googlePlaceDetails?.opening_hours?.weekday_text ? (
                      <List dense disablePadding>
                        {googlePlaceDetails.opening_hours.weekday_text
                          .slice(0, showAllHours ? 7 : 3)
                          .map((day, index) => {
                            const [dayName, hours] = day.split(': ');
                            return (
                              <ListItem key={index} disablePadding className="mb-1">
                                <ListItemIcon className="min-w-0 mr-2">
                                  <FaClock size={16} />
                                </ListItemIcon>
                                <ListItemText 
                                  primary={
                                    <Box className="flex justify-between">
                                      <Typography variant="body2" fontWeight="medium">
                                        {dayName}
                                      </Typography>
                                      <Typography variant="body2">
                                        {hours}
                                      </Typography>
                                    </Box>
                                  }
                                />
                              </ListItem>
                            );
                          })
                        }
                      </List>
                    ) : (
                      <Typography variant="body2" color="textSecondary">
                        Hours not available
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
            
            {/* Map */}
            <Typography variant="h5" className="font-bold mb-3">
              Location
            </Typography>
            <MapView 
              place={{
                ...currentPlace,
                placeId: googlePlaceId
              }}
              height="400px"
              mapRef={mapRef}
              showInfoWindow={true}
              showDirectionsButton={true}
              onDirectionsClick={getDirections}
            />
          </Box>
        )}
        
        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Reviews
            </Typography>
            
            {/* Google Reviews */}
            {googlePlaceId && (
              <Box className="mb-6">
                <Typography variant="h6" className="font-bold mb-3">
                  Google Reviews
                </Typography>
                <GoogleReviews 
                  placeId={googlePlaceId}
                  maxReviews={showAllReviews ? 10 : 3}
                />
                <Box className="mt-2 text-right">
                  <Button 
                    size="small" 
                    endIcon={showAllReviews ? <FaChevronUp /> : <FaChevronDown />}
                    onClick={toggleShowAllReviews}
                  >
                    {showAllReviews ? 'Show Less' : 'Show More'}
                  </Button>
                </Box>
              </Box>
            )}
            
            {/* User Reviews */}
            <Box>
              <Typography variant="h6" className="font-bold mb-3">
                Traveler Reviews
              </Typography>
              
              <Box className="space-y-4">
                {reviews.map((review, index) => (
                  <Paper key={index} className="p-4 rounded-lg">
                    <Box className="flex items-start">
                      <img 
                        src={review.userAvatar} 
                        alt={review.userName} 
                        className="w-10 h-10 rounded-full mr-3"
                      />
                      <Box>
                        <Box className="flex items-center mb-1">
                          <Typography variant="subtitle1" fontWeight="medium">
                            {review.userName}
                          </Typography>
                          <Typography variant="caption" color="textSecondary" className="ml-2">
                            {review.date}
                          </Typography>
                        </Box>
                        
                        <Box className="flex mb-2">
                          <Rating value={review.rating} readOnly size="small" />
                        </Box>
                        
                        <Typography variant="body1" className="mb-2">
                          {review.text}
                        </Typography>
                        
                        <Box className="flex items-center text-gray-500 text-sm">
                          <Button 
                            startIcon={<FaThumbsUp />} 
                            size="small"
                            color="primary"
                          >
                            Helpful ({review.helpfulCount})
                          </Button>
                          <Button 
                            startIcon={<FaComments />} 
                            size="small"
                            color="primary"
                            className="ml-4"
                          >
                            Reply
                          </Button>
                        </Box>
                      </Box>
                    </Box>
                  </Paper>
                ))}
              </Box>
            </Box>
          </Box>
        )}
        
        {/* Details Tab */}
        {activeTab === 'details' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Details
            </Typography>
            
            {/* Google Place Info */}
            <Box>
              <Typography variant="h6" className="font-bold mb-2">
                Contact Information
              </Typography>
              <Box className="flex flex-wrap gap-2 mb-4">
                {googlePlaceDetails?.formatted_phone_number && (
                  <Chip 
                    label={googlePlaceDetails.formatted_phone_number}
                    variant="outlined"
                    icon={<FaPhone />}
                    component="a"
                    href={`tel:${googlePlaceDetails.formatted_phone_number.replace(/\s/g, '')}`}
                    clickable
                  />
                )}
                {googlePlaceDetails?.website && (
                  <Chip 
                    label="Website"
                    variant="outlined"
                    icon={<FaGlobe />}
                    component="a"
                    href={googlePlaceDetails.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    clickable
                  />
                )}
              </Box>
            </Box>
            
            <Box>
              <Typography variant="h6" className="font-bold mb-2">
                Hours of Operation
              </Typography>
              <Box className="flex flex-col gap-1 mb-4">
                {googlePlaceDetails?.opening_hours?.weekday_text ? (
                  googlePlaceDetails.opening_hours.weekday_text.map((day, index) => (
                    <Chip 
                      key={index}
                      label={day}
                      variant="outlined"
                      icon={<FaClock />}
                    />
                  ))
                ) : (
                  <Typography variant="body2" color="textSecondary">
                    Hours not available
                  </Typography>
                )}
              </Box>
            </Box>
            
            <Box>
              <Typography variant="h6" className="font-bold mb-2">
                Features & Amenities
              </Typography>
              <Box className="flex flex-wrap gap-2 mb-4">
                {googlePlaceDetails?.types && googlePlaceDetails.types.map((type, index) => (
                  <Chip 
                    key={index}
                    label={type.replace(/_/g, ' ')}
                    variant="outlined"
                    icon={getAmenityIcon(type)}
                  />
                ))}
              </Box>
            </Box>
            
            {/* Price Level */}
            {googlePlaceDetails?.price_level && (
              <Box>
                <Typography variant="h6" className="font-bold mb-2">
                  Price Level
                </Typography>
                <Box className="flex items-center mb-4">
                  <Typography variant="body1">
                    {Array(googlePlaceDetails.price_level).fill('$').join('')}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" className="ml-2">
                    ({getPriceDescription(googlePlaceDetails.price_level)})
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
        )}
        
        {/* Live Updates Tab */}
        {activeTab === 'updates' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Live Updates
            </Typography>
            
            <Box className="space-y-4">
              {liveUpdates.map((update, index) => (
                <Paper key={index} className="p-4 rounded-lg">
                  <Box className="flex items-start">
                    <img 
                      src={update.userAvatar} 
                      alt={update.userName} 
                      className="w-10 h-10 rounded-full mr-3"
                    />
                    <Box>
                      <Box className="flex items-center mb-1">
                        <Typography variant="subtitle1" fontWeight="medium">
                          {update.userName}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" className="ml-2">
                          {update.time}
                        </Typography>
                      </Box>
                      
                      <Typography variant="body1" className="mb-2">
                        {update.text}
                      </Typography>
                      
                      {update.image && (
                        <img 
                          src={update.image} 
                          alt="Update" 
                          className="w-full max-w-md rounded-lg mb-2"
                        />
                      )}
                      
                      <Box className="flex items-center text-gray-500 text-sm">
                        <Button 
                          startIcon={<FaThumbsUp />} 
                          size="small"
                          color="primary"
                        >
                          Helpful ({update.likes})
                        </Button>
                        <Button 
                          startIcon={<FaComments />} 
                          size="small"
                          color="primary"
                          className="ml-4"
                        >
                          Reply
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </Paper>
              ))}
            </Box>
          </Box>
        )}
        
        {/* Nearby Tab */}
        {activeTab === 'nearby' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Nearby Places
            </Typography>
            
            {loadingNearby ? (
              <Box className="flex justify-center py-8">
                <CircularProgress />
              </Box>
            ) : (
              <>
                {/* Nearby Restaurants */}
                {nearbyPlaces.restaurants && nearbyPlaces.restaurants.length > 0 && (
                  <Box className="mb-6">
                    <Typography variant="h6" className="font-bold mb-3 flex items-center">
                      <FaUtensils className="mr-2" /> Restaurants
                    </Typography>
                    <Grid container spacing={2}>
                      {nearbyPlaces.restaurants.slice(0, 6).map((place, index) => (
                        <Grid item xs={12} sm={6} md={4} key={index}>
                          <Card 
                            variant="outlined" 
                            className="h-full cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => navigate(`/place/${place.place_id}`)}
                          >
                            <CardContent>
                              <Typography variant="subtitle1" className="font-bold mb-1">
                                {place.name}
                              </Typography>
                              <Typography variant="body2" color="textSecondary" className="mb-2">
                                {place.vicinity}
                              </Typography>
                              {place.rating && (
                                <Box className="flex items-center">
                                  <Rating value={place.rating} readOnly size="small" />
                                  <Typography variant="body2" className="ml-1">
                                    ({place.user_ratings_total || 0})
                                  </Typography>
                                </Box>
                              )}
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
                
                {/* Nearby Hotels */}
                {nearbyPlaces.hotels && nearbyPlaces.hotels.length > 0 && (
                  <Box className="mb-6">
                    <Typography variant="h6" className="font-bold mb-3 flex items-center">
                      <FaHotel className="mr-2" /> Hotels
                    </Typography>
                    <Grid container spacing={2}>
                      {nearbyPlaces.hotels.slice(0, 6).map((place, index) => (
                        <Grid item xs={12} sm={6} md={4} key={index}>
                          <Card 
                            variant="outlined" 
                            className="h-full cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => navigate(`/place/${place.place_id}`)}
                          >
                            <CardContent>
                              <Typography variant="subtitle1" className="font-bold mb-1">
                                {place.name}
                              </Typography>
                              <Typography variant="body2" color="textSecondary" className="mb-2">
                                {place.vicinity}
                              </Typography>
                              {place.rating && (
                                <Box className="flex items-center">
                                  <Rating value={place.rating} readOnly size="small" />
                                  <Typography variant="body2" className="ml-1">
                                    ({place.user_ratings_total || 0})
                                  </Typography>
                                </Box>
                              )}
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
                
                {/* Nearby Attractions */}
                {nearbyPlaces.attractions && nearbyPlaces.attractions.length > 0 && (
                  <Box className="mb-6">
                    <Typography variant="h6" className="font-bold mb-3 flex items-center">
                      <FaTicketAlt className="mr-2" /> Attractions
                    </Typography>
                    <Grid container spacing={2}>
                      {nearbyPlaces.attractions.slice(0, 6).map((place, index) => (
                        <Grid item xs={12} sm={6} md={4} key={index}>
                          <Card 
                            variant="outlined" 
                            className="h-full cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => navigate(`/place/${place.place_id}`)}
                          >
                            <CardContent>
                              <Typography variant="subtitle1" className="font-bold mb-1">
                                {place.name}
                              </Typography>
                              <Typography variant="body2" color="textSecondary" className="mb-2">
                                {place.vicinity}
                              </Typography>
                              {place.rating && (
                                <Box className="flex items-center">
                                  <Rating value={place.rating} readOnly size="small" />
                                  <Typography variant="body2" className="ml-1">
                                    ({place.user_ratings_total || 0})
                                  </Typography>
                                </Box>
                              )}
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
                
                {/* Nearby Shopping */}
                {nearbyPlaces.shopping && nearbyPlaces.shopping.length > 0 && (
                  <Box>
                    <Typography variant="h6" className="font-bold mb-3 flex items-center">
                      <FaShoppingBag className="mr-2" /> Shopping
                    </Typography>
                    <Grid container spacing={2}>
                      {nearbyPlaces.shopping.slice(0, 6).map((place, index) => (
                        <Grid item xs={12} sm={6} md={4} key={index}>
                          <Card 
                            variant="outlined" 
                            className="h-full cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => navigate(`/place/${place.place_id}`)}
                          >
                            <CardContent>
                              <Typography variant="subtitle1" className="font-bold mb-1">
                                {place.name}
                              </Typography>
                              <Typography variant="body2" color="textSecondary" className="mb-2">
                                {place.vicinity}
                              </Typography>
                              {place.rating && (
                                <Box className="flex items-center">
                                  <Rating value={place.rating} readOnly size="small" />
                                  <Typography variant="body2" className="ml-1">
                                    ({place.user_ratings_total || 0})
                                  </Typography>
                                </Box>
                              )}
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
              </>
            )}
          </Box>
        )}
      </Paper>
    </div>
  )
}

// Helper function to get icon for amenity
const getAmenityIcon = (type) => {
  switch (type) {
    case 'restaurant':
    case 'food':
    case 'meal_takeaway':
    case 'meal_delivery':
      return <FaUtensils />;
    case 'lodging':
    case 'hotel':
      return <FaHotel />;
    case 'shopping_mall':
    case 'store':
    case 'clothing_store':
      return <FaShoppingBag />;
    case 'tourist_attraction':
    case 'museum':
    case 'amusement_park':
      return <FaTicketAlt />;
    default:
      return <FaInfoCircle />;
  }
};

// Helper function to get price description
const getPriceDescription = (priceLevel) => {
  switch (priceLevel) {
    case 0:
      return 'Free';
    case 1:
      return 'Inexpensive';
    case 2:
      return 'Moderate';
    case 3:
      return 'Expensive';
    case 4:
      return 'Very Expensive';
    default:
      return 'Not available';
  }
};

export default PlaceDetails;
