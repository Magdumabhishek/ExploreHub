import React, { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  IconButton,
  Button,
  CircularProgress,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Paper,
  Rating,
  Snackbar,
  Alert,
  Divider,
  CardMedia,
  CardActionArea,
  Tooltip
} from '@mui/material';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import CloseIcon from '@mui/icons-material/Close';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import LanguageIcon from '@mui/icons-material/Language';
import StarIcon from '@mui/icons-material/Star';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DirectionsIcon from '@mui/icons-material/Directions';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NavigationIcon from '@mui/icons-material/Navigation';
import CategoryIcon from '@mui/icons-material/Category';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import PeopleIcon from '@mui/icons-material/People';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { googleMapsService } from '../../services/googleMapsService';
import PlaceDetailMap from '../maps/PlaceDetailMap';
import StreetView from '../maps/StreetView';
import { addNewPlace } from '../../redux/slices/placesSlice';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`place-tabpanel-${index}`}
      aria-labelledby={`place-tab-${index}`}
      style={{ height: '100%', overflow: 'auto' }}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const PlaceDetail = ({ 
  open, 
  onClose, 
  place, 
  placeId, 
  showNavigation = false 
}) => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [userLocation, setUserLocation] = useState(null);
  const [navigationMode, setNavigationMode] = useState(false);
  const [route, setRoute] = useState(null);
  const [steps, setSteps] = useState([]);
  const [routeError, setRouteError] = useState(null);
  const [travelMode, setTravelMode] = useState('DRIVING');
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSeverity, setAlertSeverity] = useState('info');
  const [morePhotos, setMorePhotos] = useState([]);
  const [loadingMorePhotos, setLoadingMorePhotos] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [fullscreenMap, setFullscreenMap] = useState(false);
  const [arrivalNotification, setArrivalNotification] = useState(false);
  const [estimatedArrival, setEstimatedArrival] = useState(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  
  const mapRef = useRef(null);
  
  const handleClose = () => {
    setDetails(null);
    setRoute(null);
    setSteps([]);
    setTabValue(0);
    setNavigationMode(false);
    onClose();
  };
  
  const getUserLocation = async () => {
  setAlertMessage('Getting your location...');
  setAlertSeverity('info');
  setAlertOpen(true);
  try {
    const position = await googleMapsService.getCurrentLocation({}, (diag) => {
      if (diag.error) {
        setAlertMessage('Unable to get your location. Please enable location services and try again.');
        setAlertSeverity('error');
        setAlertOpen(true);
      }
    });
    setUserLocation(position);
    setAlertMessage('Location obtained!');
    setAlertSeverity('success');
    setAlertOpen(true);
  } catch (error) {
    setAlertMessage('Unable to get your location. Please enable location services and try again.');
    setUserLocation(null);
    setAlertSeverity('error');
    setAlertOpen(true);
  }
};

  
  const loadGoogleMapsAPI = async () => {
    return new Promise((resolve, reject) => {
      const existingScript = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]');
      if (existingScript) {
        if (window.google && window.google.maps) {
          resolve();
          return;
        }
        
        existingScript.addEventListener('load', () => resolve());
        existingScript.addEventListener('error', (error) => reject(error));
        return;
      }
      
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = (error) => reject(error);
      document.head.appendChild(script);
    });
  };
  
  useEffect(() => {
   
    if (open) {
      try {
        getUserLocation();
        
        if (place && place.place_id) {
          if (place.geometry && place.geometry.location) {
            setDetails(place);
            setLoading(false);
            fetchMorePhotos(place.place_id);
          } else {
            fetchPlaceDetails(place.place_id);
          }
        } else if (placeId) {
          fetchPlaceDetails(placeId);
        } else {
          setLoading(false);
          setError('No place information provided');
        }
        
        if (showNavigation) {
          setNavigationMode(true);
          setTabValue(2);
        }
      } catch (error) {
        console.error('Error in PlaceDetail useEffect:', error);
        setError('Failed to initialize place details');
        setLoading(false);
      }
    }
  }, [open, place, placeId, showNavigation]);

  const fetchPlaceDetails = async (id) => {
    setLoading(true);
    setError(null);
    
    try {
      if (!window.google || !window.google.maps) {
        try {
          await loadGoogleMapsAPI();
        } catch (apiError) {
          throw new Error('Failed to load Google Maps API. Please refresh and try again.');
        }
      }
      
      if (place && place.place_id === id && place.geometry && place.geometry.location) {
        setDetails(place);
        setLoading(false);
        fetchMorePhotos(id);
        return;
      }
      
      try {
        const placeDetails = await googleMapsService.getPlaceDetails(id);
        if (placeDetails) {
          setDetails(placeDetails);
          fetchMorePhotos(id);
        } else {
          throw new Error('Failed to fetch place details');
        }
      } catch (serviceError) {
        throw serviceError;
      }
    } catch (error) {
      setError('Failed to load place details. Please try again later.');
      setAlertMessage('Failed to load place details. Please try again.');
      setAlertSeverity('error');
      setAlertOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchMorePhotos = async (id) => {
    try {
      setLoadingMorePhotos(true);
      const photos = await googleMapsService.getPlacePhotos(id, 20);
      setMorePhotos(photos || []);
    } catch (error) {
      console.error('Error fetching additional photos:', error);
    } finally {
      setLoadingMorePhotos(false);
    }
  };

  const startNavigation = () => {
    if (!userLocation) {
      getUserLocation();
      setAlertMessage('Getting your location for navigation...');
      setAlertSeverity('info');
      setAlertOpen(true);
      return;
    }
    
    setNavigationMode(true);
    setTabValue(2);
    
    if (route && route.routes && route.routes.length > 0 && 
        route.routes[0].legs && route.routes[0].legs.length > 0) {
      const duration = route.routes[0].legs[0].duration.value;
      const arrivalTime = new Date(Date.now() + duration * 1000);
      setEstimatedArrival(arrivalTime);
    }
    
    setAlertMessage('Navigation started! Follow the directions below.');
    setAlertSeverity('success');
    setAlertOpen(true);
  };

  const toggleFullscreenMap = () => {
    setFullscreenMap(!fullscreenMap);
  };
  
  const handleToggleNavigation = () => {
    if (!userLocation) {
      getUserLocation();
      return;
    }
    
    if (route) {
      setNavigationMode(!navigationMode);
    } else {
      startNavigation();
    }
    
    setTabValue(2);
  };
  
  const handleArrival = () => {
    setArrivalNotification(true);
    setAlertMessage('You have arrived at your destination!');
    setAlertSeverity('success');
    setAlertOpen(true);
  };
  
  const updateCurrentStep = (index) => {
    setCurrentStepIndex(index);
  };

  const handleAddLocation = () => {
    if (details) {
      dispatch(addNewPlace(details));
      setAlertMessage('Location added successfully!');
      setAlertSeverity('success');
      setAlertOpen(true);
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth={fullscreenMap ? false : "lg"}
        fullWidth
        fullScreen={fullscreenMap}
        PaperProps={{
          sx: {
            borderRadius: fullscreenMap ? 0 : 2,
            maxHeight: fullscreenMap ? '100vh' : '90vh'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          p: 2,
          bgcolor: navigationMode ? 'primary.main' : 'background.paper',
          color: navigationMode ? 'primary.contrastText' : 'text.primary'
        }}>
          {details ? (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="h5" component="h2" sx={{ fontWeight: 'bold' }}>
                {details.name}
              </Typography>
              {navigationMode && estimatedArrival && (
                <Chip 
                  label={`ETA: ${estimatedArrival.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`}
                  color="secondary"
                  size="small"
                  sx={{ ml: 2 }}
                />
              )}
            </Box>
          ) : (
            <Typography variant="h5" component="h2">
              {loading ? 'Loading...' : error ? 'Error' : 'Place Details'}
            </Typography>
          )}
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            {navigationMode && (
              <Tooltip title={fullscreenMap ? "Exit fullscreen" : "Fullscreen navigation"}>
                <IconButton 
                  onClick={toggleFullscreenMap} 
                  color="inherit"
                >
                  {fullscreenMap ? <FullscreenExitIcon /> : <FullscreenIcon />}
                </IconButton>
              </Tooltip>
            )}
            <IconButton onClick={handleClose} aria-label="close" color="inherit">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent 
          dividers={!fullscreenMap} 
          sx={{ 
            p: 0,
            ...(fullscreenMap && { 
              height: 'calc(100vh - 64px)',
              display: 'flex',
              flexDirection: 'column'
            })
          }}
        >
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body1" color="error" gutterBottom>
                {error}
              </Typography>
              <Button variant="contained" onClick={handleClose} sx={{ mt: 2 }}>
                Close
              </Button>
            </Box>
          ) : details ? (
            <Box sx={{ height: fullscreenMap ? '100%' : 'auto' }}>
              {!fullscreenMap && (
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                  <Tabs
                    value={tabValue}
                    onChange={(e, newValue) => setTabValue(newValue)}
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label="place details tabs"
                  >
                    <Tab label="Overview" />
                    <Tab label="Photos" />
                    <Tab label="Navigation" />
                    <Tab label="Reviews" />
                  </Tabs>
                </Box>
              )}
              
              <Box sx={{ 
                p: fullscreenMap ? 0 : 3,
                height: fullscreenMap ? '100%' : 'auto'
              }}>
                {(tabValue === 0 && !fullscreenMap) && (
                  <Grid container spacing={3}>
                    <Grid item xs={12}>
                      <Card>
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            Basic Information
                          </Typography>
                          <List dense>
                            <ListItem>
                              <ListItemIcon>
                                <LocationOnIcon />
                              </ListItemIcon>
                              <ListItemText 
                                primary="Address" 
                                secondary={details?.formatted_address || details?.vicinity || 'Address not available'} 
                              />
                            </ListItem>
                            
                            {details?.formatted_phone_number && (
                              <ListItem>
                                <ListItemIcon>
                                  <PhoneIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary="Phone" 
                                  secondary={
                                    <a 
                                      href={`tel:${details.formatted_phone_number}`}
                                      style={{ textDecoration: 'none', color: 'inherit' }}
                                    >
                                      {details.formatted_phone_number}
                                    </a>
                                  } 
                                />
                              </ListItem>
                            )}
                            
                            {details?.website && (
                              <ListItem>
                                <ListItemIcon>
                                  <LanguageIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary="Website" 
                                  secondary={
                                    <a 
                                      href={details.website} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      style={{ textDecoration: 'none', color: 'inherit' }}
                                    >
                                      {details.website}
                                    </a>
                                  } 
                                />
                              </ListItem>
                            )}
                            
                            {details?.rating && (
                              <ListItem>
                                <ListItemIcon>
                                  <StarIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary="Rating" 
                                  secondary={
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                      <Rating 
                                        value={details.rating} 
                                        precision={0.1} 
                                        readOnly 
                                        size="small"
                                      />
                                      <Typography variant="body2" sx={{ ml: 1 }}>
                                        {details.rating} ({details.user_ratings_total || 0} reviews)
                                      </Typography>
                                    </Box>
                                  } 
                                />
                              </ListItem>
                            )}
                            
                            {details?.opening_hours && (
                              <ListItem>
                                <ListItemIcon>
                                  <AccessTimeIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary={
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                      <Typography variant="body1">Opening Hours</Typography>
                                      <Chip 
                                        label={details.opening_hours.open_now ? 'Open Now' : 'Closed'} 
                                        color={details.opening_hours.open_now ? 'success' : 'error'} 
                                        size="small" 
                                        sx={{ ml: 1 }}
                                      />
                                    </Box>
                                  } 
                                  secondary={
                                    <List dense disablePadding>
                                      {details.opening_hours.weekday_text?.map((day, index) => (
                                        <ListItem key={index} sx={{ py: 0 }}>
                                          <Typography variant="body2">{day}</Typography>
                                        </ListItem>
                                      ))}
                                    </List>
                                  } 
                                />
                              </ListItem>
                            )}
                            
                            {details?.types && details.types.length > 0 && (
                              <ListItem>
                                <ListItemIcon>
                                  <CategoryIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary="Categories" 
                                  secondary={
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                      {details.types.map((type, index) => (
                                        <Chip 
                                          key={index} 
                                          label={type.replace(/_/g, ' ')} 
                                          size="small"
                                          sx={{ textTransform: 'capitalize' }}
                                        />
                                      ))}
                                    </Box>
                                  } 
                                />
                              </ListItem>
                            )}
                            
                            {details?.price_level !== undefined && (
                              <ListItem>
                                <ListItemIcon>
                                  <AttachMoneyIcon />
                                </ListItemIcon>
                                <ListItemText 
                                  primary="Price Level" 
                                  secondary={
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                      {Array(details.price_level).fill().map((_, i) => (
                                        <AttachMoneyIcon key={i} fontSize="small" color="primary" />
                                      ))}
                                      <Typography variant="body2" sx={{ ml: 1 }}>
                                        ({['Inexpensive', 'Moderate', 'Expensive', 'Very Expensive'][details.price_level - 1] || 'Unknown'})
                                      </Typography>
                                    </Box>
                                  } 
                                />
                              </ListItem>
                            )}
                          </List>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid item xs={12}>
                      <Card sx={{ mb: 2 }}>
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            Location
                          </Typography>
                          <Box sx={{ height: '400px'}}>
                            <PlaceDetailMap 
                              place={details} 
                              userLocation={userLocation} 
                              navigationMode={false}
                              setNavigationMode={setNavigationMode}
                              ref={mapRef}
                            />
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid item xs={12}>
                      <Card>
                        <CardContent>
                          <Typography variant="h6" gutterBottom>
                            Street View
                          </Typography>
                          <Box sx={{ height: '400px' }}>
                            <StreetView 
                              position={
                                details.geometry && details.geometry.location ? 
                                {
                                  lat: typeof details.geometry.location.lat === 'function' ? 
                                    details.geometry.location.lat() : details.geometry.location.lat,
                                  lng: typeof details.geometry.location.lng === 'function' ? 
                                    details.geometry.location.lng() : details.geometry.location.lng
                                } : null
                              }
                              placeId={details.place_id}
                            />
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid item xs={12}>
                      <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>
                          Quick Actions
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Button 
                            color="primary" 
                            onClick={handleAddLocation}
                          >
                            Add this location
                          </Button>
                          
                          {!userLocation && (
                            <Button
                              variant="outlined"
                              color="primary"
                              onClick={getUserLocation}
                              startIcon={<MyLocationIcon />}
                            >
                              Get My Location
                            </Button>
                          )}
                          
                          <Button
                            variant="outlined"
                            color="primary"
                            onClick={() => setTabValue(1)}
                            startIcon={<PhotoLibraryIcon />}
                          >
                            View Photos
                          </Button>
                          
                          <Button
                            variant="outlined"
                            color="primary"
                            onClick={() => setTabValue(3)}
                            startIcon={<PeopleIcon />}
                          >
                            Read Reviews
                          </Button>
                        </Box>
                      </Paper>
                    </Grid>
                  </Grid>
                )}
                
                {(tabValue === 1 && !fullscreenMap) && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      Photos
                    </Typography>
                    
                    {loadingMorePhotos && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
                        <CircularProgress size={24} />
                      </Box>
                    )}
                    
                    <Grid container spacing={2}>
                      {details?.photos && details.photos.length > 0 && 
                        details.photos.map((photo, index) => (
                          <Grid item xs={12} sm={6} md={4} lg={3} key={`original-${index}`}>
                            <Card sx={{ height: '100%' }}>
                              <CardActionArea onClick={() => setSelectedPhoto(photo)}>
                                <CardMedia
                                  component="img"
                                  height={200}
                                  image={typeof photo.getUrl === 'function' ? photo.getUrl({ maxWidth: 800, maxHeight: 600 }) : photo.getUrl}
                                  alt={`Photo ${index + 1} of ${details.name}`}
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available';
                                  }}
                                  sx={{ objectFit: 'cover' }}
                                />
                              </CardActionArea>
                            </Card>
                          </Grid>
                        ))
                      }
                      
                      {morePhotos.length > 0 && 
                        morePhotos.map((photo, index) => (
                          <Grid item xs={12} sm={6} md={4} lg={3} key={`additional-${index}`}>
                            <Card sx={{ height: '100%' }}>
                              <CardActionArea onClick={() => setSelectedPhoto(photo)}>
                                <CardMedia
                                  component="img"
                                  height={200}
                                  image={typeof photo.getUrl === 'function' ? photo.getUrl({ maxWidth: 800, maxHeight: 600 }) : photo.getUrl}
                                  alt={`Additional photo ${index + 1} of ${details.name}`}
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available';
                                  }}
                                  sx={{ objectFit: 'cover' }}
                                />
                              </CardActionArea>
                            </Card>
                          </Grid>
                        ))
                      }
                      
                      {(!details?.photos || details.photos.length === 0) && morePhotos.length === 0 && (
                        <Grid item xs={12}>
                          <Box sx={{ textAlign: 'center', py: 4 }}>
                            <Typography variant="body1">No photos available for this place</Typography>
                          </Box>
                        </Grid>
                      )}
                    </Grid>
                    
                    <Dialog 
                      open={Boolean(selectedPhoto)} 
                      onClose={() => setSelectedPhoto(null)}
                      maxWidth="xl"
                    >
                      {selectedPhoto && (
                        <>
                          <DialogContent sx={{ p: 0 }}>
                            <img 
                              src={typeof selectedPhoto.getUrl === 'function' ? 
                                selectedPhoto.getUrl({ maxWidth: 1200, maxHeight: 900 }) : 
                                selectedPhoto.getUrl
                              }
                              alt="Full size"
                              style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://via.placeholder.com/800x600?text=Image+Not+Available';
                              }}
                            />
                          </DialogContent>
                          <DialogActions>
                            <Button onClick={() => setSelectedPhoto(null)}>Close</Button>
                          </DialogActions>
                        </>
                      )}
                    </Dialog>
                  </Box>
                )}
                
                {(tabValue === 2 || fullscreenMap) && (
                  <Box sx={{ 
                    height: fullscreenMap ? '100%' : 'auto',
                    position: 'relative'
                  }}>
                    {routeError && (
                      <Alert severity="error" sx={{ mb: 2 }}>
                        {routeError}
                      </Alert>
                    )}
                    
                    {!fullscreenMap && (
                      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          Navigation
                        </Typography>
                        <Box>
                          <Button 
                            color="primary" 
                            onClick={handleAddLocation}
                            sx={{ mr: 1 }}
                          >
                            Add this location
                          </Button>
                          
                          <Button
                            variant="outlined"
                            color="primary"
                            onClick={toggleFullscreenMap}
                            startIcon={<FullscreenIcon />}
                            disabled={!navigationMode}
                          >
                            Fullscreen
                          </Button>
                        </Box>
                      </Box>
                    )}
                    
                    {!navigationMode && !fullscreenMap && (
                      <Box sx={{ mb: 2 }}>
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={handleToggleNavigation}
                          startIcon={<NavigationIcon />}
                          disabled={!userLocation}
                          sx={{ mr: 1 }}
                        >
                          Show Directions
                        </Button>
                        
                        {!userLocation && (
                          <Button
                            variant="outlined"
                            color="primary"
                            onClick={getUserLocation}
                            startIcon={<MyLocationIcon />}
                          >
                            Get My Location
                          </Button>
                        )}
                      </Box>
                    )}
                    
                    <Box sx={{ 
                      height: fullscreenMap ? '100%' : 400,
                      borderRadius: fullscreenMap ? 0 : 1,
                      overflow: 'hidden'
                    }}>
                      <PlaceDetailMap 
                        place={details} 
                        userLocation={userLocation} 
                        navigationMode={navigationMode} 
                        setNavigationMode={setNavigationMode}
                        travelMode={travelMode} 
                        setTravelMode={setTravelMode} 
                        setRoute={setRoute} 
                        setSteps={setSteps} 
                        setRouteError={setRouteError}
                        setAlertMessage={setAlertMessage}
                        onArrival={() => {
                          setNavigationMode(false);
                          setAlertMessage('You have arrived at your destination!');
                        }}
                        onStepChange={(stepIndex) => {
                          if (steps && steps.length > 0 && stepIndex < steps.length) {
                            setCurrentStepIndex(stepIndex);
                          }
                        }}
                        ref={mapRef}
                      />
                    </Box>
                    
                    {navigationMode && steps.length > 0 && !fullscreenMap && (
                      <Paper sx={{ mt: 2, p: 2, maxHeight: 300, overflow: 'auto' }}>
                        <Typography variant="subtitle1" gutterBottom>
                          Directions
                        </Typography>
                        <List dense>
                          {steps.map((step, index) => (
                            <ListItem 
                              key={index} 
                              divider={index < steps.length - 1}
                              sx={{
                                bgcolor: currentStepIndex === index ? 'action.selected' : 'transparent',
                                borderRadius: 1
                              }}
                            >
                              <ListItemText
                                primary={
                                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Chip 
                                      label={index + 1} 
                                      size="small" 
                                      color={currentStepIndex === index ? "secondary" : "primary"} 
                                      sx={{ mr: 1, minWidth: 30 }} 
                                    />
                                    <Typography 
                                      dangerouslySetInnerHTML={{ __html: step.instructions }} 
                                      sx={{ fontWeight: currentStepIndex === index ? 'bold' : 'normal' }}
                                    />
                                  </Box>
                                }
                                secondary={
                                  <Typography variant="body2" color="text.secondary">
                                    {step.distance?.text || ''} · {step.duration?.text || ''}
                                  </Typography>
                                }
                              />
                            </ListItem>
                          ))}
                        </List>
                      </Paper>
                    )}
                  </Box>
                )}
                
                {(tabValue === 3 && !fullscreenMap) && (
                  <Box sx={{ p: 2 }}>
                    {details?.reviews && details.reviews.length > 0 ? (
                      details.reviews.map((review, index) => (
                        <Paper key={index} elevation={1} sx={{ mb: 2, p: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            {review.profile_photo_url && (
                              <Box
                                component="img"
                                src={review.profile_photo_url}
                                alt={review.author_name}
                                sx={{ 
                                  width: 40, 
                                  height: 40, 
                                  borderRadius: '50%', 
                                  mr: 1,
                                  objectFit: 'cover'
                                }}
                              />
                            )}
                            <Box>
                              <Typography variant="subtitle1">{review.author_name}</Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Rating value={review.rating} readOnly size="small" />
                                <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                                  {new Date(review.time * 1000).toLocaleDateString()}
                                </Typography>
                              </Box>
                            </Box>
                          </Box>
                          <Typography variant="body2">{review.text}</Typography>
                        </Paper>
                      ))
                    ) : (
                      <Typography variant="body1" align="center">
                        No reviews available for this place.
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body1">
                No place details available
              </Typography>
            </Box>
          )}
        </DialogContent>
        
        {!fullscreenMap && (
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleClose} variant="outlined">
              Close
            </Button>
            
            {details && (
              <Button 
                variant="contained" 
                color="primary" 
                onClick={handleAddLocation}
              >
                Add this location
              </Button>
            )}
          </DialogActions>
        )}
      </Dialog>
      
      <Dialog
        open={arrivalNotification}
        onClose={() => setArrivalNotification(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ bgcolor: 'success.main', color: 'white' }}>
          You have arrived!
        </DialogTitle>
        <DialogContent>
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <CheckCircleIcon color="success" sx={{ fontSize: 60, mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              You have reached your destination
            </Typography>
            <Typography variant="body1">
              {details?.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {details?.formatted_address || details?.vicinity}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setArrivalNotification(false);
              setNavigationMode(false);
              setTabValue(0);
            }}
            variant="contained"
            color="primary"
            fullWidth
          >
            Done
          </Button>
        </DialogActions>
      </Dialog>
      
      <Snackbar
        open={alertOpen}
        autoHideDuration={6000}
        onClose={() => setAlertOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setAlertOpen(false)} 
          severity={alertSeverity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {alertMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

function PlaceDetailErrorBoundary({ children, ...props }) {
  const [state, setState] = useState({ hasError: false, error: null });
  const dispatch = useDispatch();

  if (state.hasError) {
    return (
      <Dialog
        open={props.open}
        onClose={props.onClose}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Typography variant="h6">Error Loading Place Details</Typography>
          <IconButton
            aria-label="close"
            onClick={props.onClose}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Typography color="error" gutterBottom>
            Something went wrong while loading the place details.
          </Typography>
          <Typography variant="body2" sx={{ mt: 2 }}>
            Error: {state.error?.message || "Unknown error"}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={props.onClose}>Close</Button>
          <Button 
            color="primary" 
            onClick={() => {
              if (props.place) {
                dispatch(addNewPlace(props.place));
              }
              setState({ hasError: false, error: null });
            }}
          >
            Add this location
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return children;
}

const PlaceDetailWithErrorBoundary = (props) => (
  <PlaceDetailErrorBoundary {...props}>
    <PlaceDetail {...props} />
  </PlaceDetailErrorBoundary>
);

export default PlaceDetailWithErrorBoundary;