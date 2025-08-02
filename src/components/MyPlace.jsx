import React, { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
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
  FaComments,
  FaThumbsUp
} from 'react-icons/fa'
import { fetchMyPlaceDetails } from '../redux/slices/placesSlice'
import MapView from './maps/MapView'

const MyPlace = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { currentPlace, isLoading } = useSelector(state => state.places)
  const { reviews } = useSelector(state => state.reviews)
  const { liveUpdates } = useSelector(state => state.chat)
  
  const [activeTab, setActiveTab] = useState('overview')
  const [showStreetView, setShowStreetView] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)
  const [showAllPhotos, setShowAllPhotos] = useState(false)
  const [showAllHours, setShowAllHours] = useState(false)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [selectedTravelMode, setSelectedTravelMode] = useState('DRIVING')
  
  const mapRef = useRef(null)

  // Fetch place details from our Redux store
  useEffect(() => {
    if (id) {
      dispatch(fetchMyPlaceDetails(id))
    }
  }, [dispatch, id])
  
  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue)
  }
  
  // Toggle street view
  const toggleStreetView = () => {
    setShowStreetView(!showStreetView)
  }
  
  // Go back to previous page
  const handleGoBack = () => {
    navigate(-1)
  }
  
  // Navigate to directions page with this place as destination
  const getDirections = () => {
    const placeName = currentPlace?.name || 'Destination'
    const placeLocation = currentPlace?.address || currentPlace?.name
    const coordinates = currentPlace?.coordinates
    
    if (coordinates) {
      navigate(`/directions?destination=${encodeURIComponent(`${coordinates.lat},${coordinates.lng}`)}&destinationName=${encodeURIComponent(placeName)}&travelMode=${selectedTravelMode}`)
    } else {
      navigate(`/directions?destination=${encodeURIComponent(placeLocation)}&travelMode=${selectedTravelMode}`)
    }
  }

  // Toggle favorite status
  const toggleFavorite = () => {
    setIsFavorite(!isFavorite)
  }
  
  // Handle travel mode change
  const handleTravelModeChange = (mode) => {
    setSelectedTravelMode(mode)
  }
  
  // Toggle show all photos
  const toggleShowAllPhotos = () => {
    setShowAllPhotos(!showAllPhotos)
  }
  
  // Toggle show all hours
  const toggleShowAllHours = () => {
    setShowAllHours(!showAllHours)
  }
  
  // Toggle show all reviews
  const toggleShowAllReviews = () => {
    setShowAllReviews(!showAllReviews)
  }
  
  // Loading state
  if (isLoading) {
    return (
      <Box className="flex items-center justify-center py-16">
        <CircularProgress />
      </Box>
    )
  }
  
  // Error state - no place found
  if (!currentPlace) {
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
    )
  }
  
  // Get primary photo from current place
  const getPrimaryPhoto = () => {
    if (currentPlace?.imageUrl?.length > 0) {
      return currentPlace.imageUrl
    }
    // Fallback image
    return 'https://source.unsplash.com/1200x800/?travel,destination'
  }
  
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
        {/* Single Image */}
        <Box className="relative h-96">
          <img 
            src={getPrimaryPhoto()} 
            alt={currentPlace.name} 
            className="w-full h-full object-cover"
          />
          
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
            {currentPlace.images?.length > 1 && (
              <IconButton 
                className="bg-white shadow-md hover:bg-gray-100"
                onClick={toggleShowAllPhotos}
              >
                <FaCamera className="text-primary-600" />
              </IconButton>
            )}
          </Box>
        </Box>
        
        <Box className="p-6">
          <Box className="flex items-center text-sm text-gray-500 mb-2">
            <FaMapMarkerAlt className="mr-1" />
            <Typography variant="body2">{currentPlace.address || currentPlace.location}</Typography>
          </Box>
          
          <Typography variant="h4" className="font-bold mb-3">
            {currentPlace.name}
          </Typography>
          
          <Box className="flex items-center mb-4">
            <Box className="flex mr-2">
              <Rating 
                value={currentPlace.rating || 0} 
                precision={0.5} 
                readOnly 
                size="medium"
              />
            </Box>
            <Typography variant="body1" fontWeight="medium">
              {currentPlace.rating || 0}
            </Typography>
            <Typography variant="body2" color="textSecondary" className="ml-1">
              ({currentPlace.reviewCount || 0} reviews)
            </Typography>
            <span className="mx-2">•</span>
            <Typography variant="body2" color="textSecondary">
              {currentPlace.category}
            </Typography>
            {currentPlace.price && (
              <>
                <span className="mx-2">•</span>
                <Typography variant="body1" fontWeight="medium">
                  {currentPlace.price}
                </Typography>
              </>
            )}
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
            
            {currentPlace.coordinates && (
              <Button 
                variant="outlined" 
                color="primary" 
                startIcon={<FaStreetView />}
                onClick={toggleStreetView}
              >
                Street View
              </Button>
            )}
            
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
          </Tabs>
        </Box>
      </Paper>
      
      {/* Street View Modal (conditionally rendered) */}
      {showStreetView && currentPlace.coordinates && (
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
              coordinates={currentPlace.coordinates}
              height="400px"
            />
          </Box>
        </Paper>
      )}
      
      {/* All Photos Modal */}
      {showAllPhotos && currentPlace.images?.length > 1 && (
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
              {currentPlace.images.map((photo, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <img 
                    src={photo} 
                    alt={`${currentPlace.name} - Photo ${index + 1}`} 
                    className="w-full h-64 object-cover rounded-lg"
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        </Paper>
      )}
      
      {/* Rest of the component remains the same... */}
      <Paper className="rounded-xl shadow-md overflow-hidden p-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              About {currentPlace.name}
            </Typography>
            
            <Typography variant="body1" className="mb-6">
              {currentPlace.description || 'No description available.'}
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
                      {currentPlace.phone && (
                        <ListItem disablePadding className="mb-2">
                          <ListItemIcon className="min-w-0 mr-2">
                            <FaPhone size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={currentPlace.phone}
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      )}
                      
                      {currentPlace.website && (
                        <ListItem disablePadding className="mb-2">
                          <ListItemIcon className="min-w-0 mr-2">
                            <FaGlobe size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={
                              <a 
                                href={currentPlace.website} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {currentPlace.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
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
                          primary={currentPlace.address || currentPlace.location}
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
                      {currentPlace.hours?.length > 0 && (
                        <Button 
                          size="small" 
                          endIcon={showAllHours ? <FaChevronUp /> : <FaChevronDown />}
                          onClick={toggleShowAllHours}
                        >
                          {showAllHours ? 'Less' : 'More'}
                        </Button>
                      )}
                    </Box>
                    
                    {currentPlace.hours?.length > 0 ? (
                      <List dense disablePadding>
                        {currentPlace.hours
                          .slice(0, showAllHours ? 7 : 3)
                          .map((day, index) => (
                            <ListItem key={index} disablePadding className="mb-1">
                              <ListItemIcon className="min-w-0 mr-2">
                                <FaClock size={16} />
                              </ListItemIcon>
                              <ListItemText 
                                primary={
                                  <Box className="flex justify-between">
                                    <Typography variant="body2" fontWeight="medium">
                                      {day.day}
                                    </Typography>
                                    <Typography variant="body2">
                                      {day.hours}
                                    </Typography>
                                  </Box>
                                }
                              />
                            </ListItem>
                          ))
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
            {currentPlace.coordinates && (
              <>
                <Typography variant="h5" className="font-bold mb-3">
                  Location
                </Typography>
                <MapView 
                  place={currentPlace}
                  height="400px"
                  mapRef={mapRef}
                  showInfoWindow={true}
                  showDirectionsButton={true}
                  onDirectionsClick={getDirections}
                />
              </>
            )}
          </Box>
        )}
        
        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Reviews
            </Typography>
            
            {/* User Reviews */}
            <Box>
              <Typography variant="h6" className="font-bold mb-3">
                Traveler Reviews
              </Typography>
              
              {reviews.length > 0 ? (
                <Box className="space-y-4">
                  {reviews
                    .slice(0, showAllReviews ? reviews.length : 3)
                    .map((review, index) => (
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
                                Helpful ({review.helpfulCount || 0})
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
                    ))
                  }
                  
                  {reviews.length > 3 && (
                    <Box className="mt-2 text-center">
                      <Button 
                        size="small" 
                        endIcon={showAllReviews ? <FaChevronUp /> : <FaChevronDown />}
                        onClick={toggleShowAllReviews}
                      >
                        {showAllReviews ? 'Show Less' : `Show All (${reviews.length})`}
                      </Button>
                    </Box>
                  )}
                </Box>
              ) : (
                <Typography variant="body1" color="textSecondary">
                  No reviews yet. Be the first to review!
                </Typography>
              )}
            </Box>
          </Box>
        )}
        
        {/* Details Tab */}
        {activeTab === 'details' && (
          <Box>
            <Typography variant="h5" className="font-bold mb-4">
              Details
            </Typography>
            
            {/* Contact Info */}
            <Box>
              <Typography variant="h6" className="font-bold mb-2">
                Contact Information
              </Typography>
              <Box className="flex flex-wrap gap-2 mb-4">
                {currentPlace.phone && (
                  <Chip 
                    label={currentPlace.phone}
                    variant="outlined"
                    icon={<FaPhone />}
                    component="a"
                    href={`tel:${currentPlace.phone.replace(/\s/g, '')}`}
                    clickable
                  />
                )}
                {currentPlace.website && (
                  <Chip 
                    label="Website"
                    variant="outlined"
                    icon={<FaGlobe />}
                    component="a"
                    href={currentPlace.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    clickable
                  />
                )}
                {currentPlace.email && (
                  <Chip 
                    label="Email"
                    variant="outlined"
                    icon={<FaEnvelope />}
                    component="a"
                    href={`mailto:${currentPlace.email}`}
                    clickable
                  />
                )}
              </Box>
            </Box>
            
            {/* Hours */}
            {currentPlace.hours?.length > 0 && (
              <Box>
                <Typography variant="h6" className="font-bold mb-2">
                  Hours of Operation
                </Typography>
                <Box className="flex flex-col gap-1 mb-4">
                  {currentPlace.hours.map((day, index) => (
                    <Chip 
                      key={index}
                      label={`${day.day}: ${day.hours}`}
                      variant="outlined"
                      icon={<FaClock />}
                    />
                  ))}
                </Box>
              </Box>
            )}
            
            {/* Features & Amenities */}
            {currentPlace.amenities?.length > 0 && (
              <Box>
                <Typography variant="h6" className="font-bold mb-2">
                  Features & Amenities
                </Typography>
                <Box className="flex flex-wrap gap-2 mb-4">
                  {currentPlace.amenities.map((amenity, index) => (
                    <Chip 
                      key={index}
                      label={amenity}
                      variant="outlined"
                      icon={getAmenityIcon(amenity)}
                    />
                  ))}
                </Box>
              </Box>
            )}
            
            {/* Price Level */}
            {currentPlace.price && (
              <Box>
                <Typography variant="h6" className="font-bold mb-2">
                  Price Level
                </Typography>
                <Typography variant="body1" className="mb-4">
                  {currentPlace.price}
                </Typography>
              </Box>
            )}
            
            {/* Additional Info */}
            {currentPlace.additionalInfo && (
              <Box>
                <Typography variant="h6" className="font-bold mb-2">
                  Additional Information
                </Typography>
                <Typography variant="body1" className="mb-4">
                  {currentPlace.additionalInfo}
                </Typography>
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
            
            {liveUpdates.length > 0 ? (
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
                            Helpful ({update.likes || 0})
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
            ) : (
              <Typography variant="body1" color="textSecondary">
                No live updates available yet.
              </Typography>
            )}
          </Box>
        )}
      </Paper>
    </div>
  )
}

// Helper function to get icon for amenity
const getAmenityIcon = (amenity) => {
  const lowerAmenity = amenity.toLowerCase()
  if (lowerAmenity.includes('restaurant') || lowerAmenity.includes('food') || lowerAmenity.includes('dining')) {
    return <FaUtensils />
  } else if (lowerAmenity.includes('hotel') || lowerAmenity.includes('lodging') || lowerAmenity.includes('stay')) {
    return <FaHotel />
  } else if (lowerAmenity.includes('shop') || lowerAmenity.includes('store') || lowerAmenity.includes('mall')) {
    return <FaShoppingBag />
  } else if (lowerAmenity.includes('tour') || lowerAmenity.includes('attraction') || lowerAmenity.includes('museum')) {
    return <FaTicketAlt />
  } else if (lowerAmenity.includes('wifi')) {
    return <FaWifi />
  } else if (lowerAmenity.includes('parking')) {
    return <FaParking />
  } else if (lowerAmenity.includes('accessible') || lowerAmenity.includes('wheelchair')) {
    return <FaWheelchair />
  }
  return <FaInfoCircle />
}

export default MyPlace