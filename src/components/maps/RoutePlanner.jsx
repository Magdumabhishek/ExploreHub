import React, { useState, useEffect, useRef } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  Button, 
  TextField, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  IconButton,
  CircularProgress
} from '@mui/material';
import { 
  FaDirections, 
  FaWalking, 
  FaCar, 
  FaBus, 
  FaBicycle,
  FaExchangeAlt,
  FaMapMarkerAlt,
  FaLocationArrow,
  FaClock,
  FaRoad,
  FaTimes
} from 'react-icons/fa';
import GooglePlacesAutocomplete from './GooglePlacesAutocomplete';
import { googleMapsService } from '../../services/googleMapsService';

/**
 * RoutePlanner component for planning routes between locations
 * @param {Object} props Component props
 * @param {Object} props.map Google Maps instance
 * @param {Object} props.origin Optional starting point {lat, lng} or place_id
 * @param {Object} props.destination Optional destination {lat, lng} or place_id
 * @param {Function} props.onRouteCalculated Callback when route is calculated
 */
const RoutePlanner = ({ 
  map, 
  origin = null, 
  destination = null,
  onRouteCalculated = null
}) => {
  const [originPlace, setOriginPlace] = useState(null);
  const [destinationPlace, setDestinationPlace] = useState(null);
  const [travelMode, setTravelMode] = useState('DRIVING');
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showDirections, setShowDirections] = useState(false);
  const directionsRendererRef = useRef(null);
  
  // Initialize Google Maps Directions Renderer
  useEffect(() => {
    if (!window.google || !map) return;
    
    directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
      map,
      suppressMarkers: false,
      preserveViewport: false,
      polylineOptions: {
        strokeColor: '#4285F4',
        strokeWeight: 5,
        strokeOpacity: 0.8
      }
    });
    
    return () => {
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
        directionsRendererRef.current = null;
      }
    };
  }, [map]);
  
  // Set initial origin and destination if provided
  useEffect(() => {
    const initializeRoute = async () => {
      try {
        // Set origin if provided
        if (origin) {
          if (typeof origin === 'string' && origin.startsWith('place_id:')) {
            // It's a place ID
            const placeId = origin.replace('place_id:', '');
            const placeDetails = await googleMapsService.getPlaceDetails(placeId);
            setOriginPlace({
              name: placeDetails.name,
              placeId: placeDetails.place_id,
              location: placeDetails.geometry.location,
              address: placeDetails.formatted_address
            });
          } else if (origin.lat && origin.lng) {
            // It's coordinates
            setOriginPlace({
              location: origin,
              name: 'Current Location',
              address: `${origin.lat.toFixed(6)}, ${origin.lng.toFixed(6)}`
            });
          }
        }
        
        // Set destination if provided
        if (destination) {
          if (typeof destination === 'string' && destination.startsWith('place_id:')) {
            // It's a place ID
            const placeId = destination.replace('place_id:', '');
            const placeDetails = await googleMapsService.getPlaceDetails(placeId);
            setDestinationPlace({
              name: placeDetails.name,
              placeId: placeDetails.place_id,
              location: placeDetails.geometry.location,
              address: placeDetails.formatted_address
            });
          } else if (destination.lat && destination.lng) {
            // It's coordinates
            setDestinationPlace({
              location: destination,
              name: 'Selected Location',
              address: `${destination.lat.toFixed(6)}, ${destination.lng.toFixed(6)}`
            });
          }
        }
        
        // Calculate route if both origin and destination are set
        if (origin && destination) {
          calculateRoute();
        }
      } catch (error) {
        console.error('Error initializing route:', error);
        setError('Failed to initialize route. Please try again.');
      }
    };
    
    if ((origin || destination) && window.google && map) {
      initializeRoute();
    }
  }, [origin, destination, map]);
  
  // Handle origin place selection
  const handleOriginSelect = (place) => {
    setOriginPlace({
      name: place.name,
      placeId: place.place_id,
      location: place.geometry.location,
      address: place.formatted_address
    });
    
    if (destinationPlace) {
      calculateRoute(
        { placeId: place.place_id },
        destinationPlace.placeId 
          ? { placeId: destinationPlace.placeId } 
          : destinationPlace.location
      );
    }
  };
  
  // Handle destination place selection
  const handleDestinationSelect = (place) => {
    setDestinationPlace({
      name: place.name,
      placeId: place.place_id,
      location: place.geometry.location,
      address: place.formatted_address
    });
    
    if (originPlace) {
      calculateRoute(
        originPlace.placeId 
          ? { placeId: originPlace.placeId } 
          : originPlace.location,
        { placeId: place.place_id }
      );
    }
  };
  
  // Swap origin and destination
  const handleSwapLocations = () => {
    const temp = originPlace;
    setOriginPlace(destinationPlace);
    setDestinationPlace(temp);
    
    if (originPlace && destinationPlace) {
      calculateRoute(
        destinationPlace.placeId 
          ? { placeId: destinationPlace.placeId } 
          : destinationPlace.location,
        originPlace.placeId 
          ? { placeId: originPlace.placeId } 
          : originPlace.location
      );
    }
  };
  
  // Use current location as origin
  const handleUseCurrentLocation = async () => {
    try {
      setLoading(true);
      const position = await googleMapsService.getCurrentLocation();
      
      setOriginPlace({
        name: 'Current Location',
        location: position,
        address: `${position.lat.toFixed(6)}, ${position.lng.toFixed(6)}`
      });
      
      if (destinationPlace) {
        calculateRoute(
          position,
          destinationPlace.placeId 
            ? { placeId: destinationPlace.placeId } 
            : destinationPlace.location
        );
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error getting current location:', error);
      setError('Failed to get your current location. Please check your browser permissions.');
      setLoading(false);
    }
  };
  
  // Clear route
  const handleClearRoute = () => {
    setOriginPlace(null);
    setDestinationPlace(null);
    setRoute(null);
    setShowDirections(false);
    setError(null);
    
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setDirections({ routes: [] });
    }
  };
  
  // Calculate route
  const calculateRoute = async (start = null, end = null) => {
    try {
      if (!window.google || !map) {
        setError('Google Maps is not loaded. Please refresh the page.');
        return;
      }
      
      const originLocation = start || (originPlace?.placeId 
        ? { placeId: originPlace.placeId } 
        : originPlace?.location);
        
      const destinationLocation = end || (destinationPlace?.placeId 
        ? { placeId: destinationPlace.placeId } 
        : destinationPlace?.location);
      
      if (!originLocation || !destinationLocation) {
        setError('Please select both origin and destination.');
        return;
      }
      
      setLoading(true);
      setError(null);
      
      const result = await googleMapsService.calculateRoute(
        originLocation,
        destinationLocation,
        travelMode
      );
      
      if (result && result.routes && result.routes.length > 0) {
        setRoute(result);
        
        if (directionsRendererRef.current) {
          directionsRendererRef.current.setDirections(result);
        }
        
        // Call the callback if provided
        if (onRouteCalculated) {
          onRouteCalculated(result);
        }
        
        setShowDirections(true);
      } else {
        setError('No route found. Please try different locations.');
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error calculating route:', error);
      setError('Failed to calculate route. Please try again.');
      setLoading(false);
    }
  };
  
  // Format duration
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours} hr ${minutes} min`;
    } else {
      return `${minutes} min`;
    }
  };
  
  // Format distance
  const formatDistance = (meters) => {
    const miles = meters * 0.000621371;
    
    if (miles >= 10) {
      return `${miles.toFixed(0)} mi`;
    } else {
      return `${miles.toFixed(1)} mi`;
    }
  };
  
  return (
    <Paper className="p-4 rounded-lg shadow-md">
      <Box className="flex items-center justify-between mb-4">
        <Typography variant="h6" className="font-bold">
          <FaDirections className="inline-block mr-2 text-primary-600" />
          Route Planner
        </Typography>
        
        {(originPlace || destinationPlace) && (
          <IconButton 
            size="small" 
            onClick={handleClearRoute}
            aria-label="Clear route"
          >
            <FaTimes />
          </IconButton>
        )}
      </Box>
      
      {/* Location inputs */}
      <Box className="space-y-3 mb-4">
        <Box className="flex items-center space-x-2">
          <Box className="flex-grow">
            <GooglePlacesAutocomplete
              placeholder="Starting point"
              onPlaceSelect={handleOriginSelect}
              inputProps={{
                startAdornment: (
                  <Box className="flex items-center">
                    <FaMapMarkerAlt className="text-green-600 mr-2" />
                  </Box>
                )
              }}
            />
          </Box>
          
          <IconButton 
            color="primary" 
            onClick={handleUseCurrentLocation}
            disabled={loading}
            aria-label="Use current location"
          >
            <FaLocationArrow />
          </IconButton>
        </Box>
        
        {originPlace && (
          <Chip 
            label={originPlace.name}
            onDelete={() => setOriginPlace(null)}
            className="ml-6"
          />
        )}
        
        <Box className="flex justify-center">
          <IconButton 
            color="primary" 
            onClick={handleSwapLocations}
            disabled={!originPlace || !destinationPlace}
            aria-label="Swap locations"
          >
            <FaExchangeAlt />
          </IconButton>
        </Box>
        
        <Box className="flex-grow">
          <GooglePlacesAutocomplete
            placeholder="Destination"
            onPlaceSelect={handleDestinationSelect}
            inputProps={{
              startAdornment: (
                <Box className="flex items-center">
                  <FaMapMarkerAlt className="text-red-600 mr-2" />
                </Box>
              )
            }}
          />
        </Box>
        
        {destinationPlace && (
          <Chip 
            label={destinationPlace.name}
            onDelete={() => setDestinationPlace(null)}
            className="ml-6"
          />
        )}
      </Box>
      
      {/* Travel mode selection */}
      <Box className="flex justify-between mb-4">
        <Button
          variant={travelMode === 'DRIVING' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => setTravelMode('DRIVING')}
          startIcon={<FaCar />}
          size="small"
        >
          Drive
        </Button>
        
        <Button
          variant={travelMode === 'WALKING' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => setTravelMode('WALKING')}
          startIcon={<FaWalking />}
          size="small"
        >
          Walk
        </Button>
        
        <Button
          variant={travelMode === 'BICYCLING' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => setTravelMode('BICYCLING')}
          startIcon={<FaBicycle />}
          size="small"
        >
          Bike
        </Button>
        
        <Button
          variant={travelMode === 'TRANSIT' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => setTravelMode('TRANSIT')}
          startIcon={<FaBus />}
          size="small"
        >
          Transit
        </Button>
      </Box>
      
      {/* Action button */}
      <Button
        variant="contained"
        color="primary"
        fullWidth
        onClick={() => calculateRoute()}
        disabled={!originPlace || !destinationPlace || loading}
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <FaDirections />}
        className="mb-4"
      >
        {loading ? 'Calculating...' : 'Get Directions'}
      </Button>
      
      {/* Error message */}
      {error && (
        <Typography color="error" className="mb-4 text-center">
          {error}
        </Typography>
      )}
      
      {/* Route summary */}
      {route && route.routes && route.routes.length > 0 && (
        <Box className="mt-4">
          <Divider className="mb-4" />
          
          <Box className="flex justify-between items-center mb-3">
            <Typography variant="subtitle1" className="font-bold">
              Route Summary
            </Typography>
            
            <Button
              variant="text"
              color="primary"
              size="small"
              onClick={() => setShowDirections(!showDirections)}
            >
              {showDirections ? 'Hide Steps' : 'Show Steps'}
            </Button>
          </Box>
          
          <Box className="flex justify-between items-center p-3 bg-gray-50 rounded-lg mb-3">
            <Box className="flex items-center">
              <FaClock className="text-gray-600 mr-2" />
              <Typography variant="body1">
                {formatDuration(route.routes[0].legs[0].duration.value)}
              </Typography>
            </Box>
            
            <Box className="flex items-center">
              <FaRoad className="text-gray-600 mr-2" />
              <Typography variant="body1">
                {formatDistance(route.routes[0].legs[0].distance.value)}
              </Typography>
            </Box>
          </Box>
          
          {/* Directions steps */}
          {showDirections && (
            <List className="border rounded-lg">
              {route.routes[0].legs[0].steps.map((step, index) => (
                <React.Fragment key={index}>
                  <ListItem>
                    <ListItemIcon>
                      {step.travel_mode === 'WALKING' ? (
                        <FaWalking className="text-green-600" />
                      ) : step.travel_mode === 'TRANSIT' ? (
                        <FaBus className="text-blue-600" />
                      ) : (
                        <FaCar className="text-primary-600" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <span dangerouslySetInnerHTML={{ __html: step.instructions }} />
                      }
                      secondary={
                        <Typography variant="body2" color="textSecondary">
                          {formatDistance(step.distance.value)} · {formatDuration(step.duration.value)}
                        </Typography>
                      }
                    />
                  </ListItem>
                  {index < route.routes[0].legs[0].steps.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>
      )}
    </Paper>
  );
};

export default RoutePlanner;
