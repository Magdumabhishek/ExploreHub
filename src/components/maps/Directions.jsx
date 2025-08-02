import React, { useState, useEffect, useRef } from 'react';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Paper, 
  Divider, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Collapse,
  Alert,
  Chip,
  Card,
  CardContent,
  CardActions
} from '@mui/material';
import { 
  FaDirections, 
  FaWalking, 
  FaBicycle, 
  FaCar, 
  FaBus, 
  FaLocationArrow, 
  FaExchangeAlt, 
  FaPlay, 
  FaStop,
  FaCompass,
  FaMapMarkerAlt,
  FaArrowRight,
  FaArrowLeft,
  FaArrowUp,
  FaArrowDown,
  FaInfoCircle,
  FaSearch,
  FaRoute,
  FaHistory,
  FaMapPin,
  FaRoad,
  FaStopwatch,
  FaTrafficLight
} from 'react-icons/fa';
import { googleMapsService } from '../../services/googleMapsService';

/**
 * Directions component for calculating and displaying routes
 * @param {Object} props Component props
 * @param {Object} props.mapRef Reference to the Google Map instance
 * @param {Function} props.onRouteCalculated Callback when route is calculated
 * @param {string} props.initialOrigin Initial origin value
 * @param {string} props.initialDestination Initial destination value
 */
const Directions = ({ 
  mapRef, 
  onRouteCalculated, 
  initialOrigin = '', 
  initialDestination = '' 
}) => {
  // State for inputs
  const [origin, setOrigin] = useState(initialOrigin);
  const [destination, setDestination] = useState(initialDestination);
  const [travelMode, setTravelMode] = useState('DRIVING');
  const [waypoints, setWaypoints] = useState([]);
  const [newWaypoint, setNewWaypoint] = useState('');
  
  // State for route
  const [route, setRoute] = useState(null);
  const [routeError, setRouteError] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  
  // State for navigation
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [currentStep, setCurrentStep] = useState(null);
  const [navigationError, setNavigationError] = useState(null);
  const [locationWatchId, setLocationWatchId] = useState(null);
  const [navigationProgress, setNavigationProgress] = useState(0);
  const [estimatedArrival, setEstimatedArrival] = useState(null);
  const [remainingDistance, setRemainingDistance] = useState(null);
  const [remainingTime, setRemainingTime] = useState(null);
  
  // State for UI
  const [showRouteDetails, setShowRouteDetails] = useState(true);
  const [showNavigationInstructions, setShowNavigationInstructions] = useState(true);
  const [recentLocations, setRecentLocations] = useState([]);
  
  // Refs
  const originInputRef = useRef(null);
  const destinationInputRef = useRef(null);
  const waypointInputRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const userMarkerRef = useRef(null);
  
  // Initialize Google Maps Directions Renderer
  useEffect(() => {
    if (!window.google || !mapRef.current) return;
    
    try {
      // Create directions renderer
      directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
        map: mapRef.current,
        suppressMarkers: false,
        polylineOptions: {
          strokeColor: '#1976D2',
          strokeWeight: 5,
          strokeOpacity: 0.7
        }
      });
      
      // Load recent locations from localStorage
      const savedLocations = localStorage.getItem('recentLocations');
      if (savedLocations) {
        setRecentLocations(JSON.parse(savedLocations));
      }
    } catch (error) {
      console.error('Error initializing directions renderer:', error);
    }
    
    // Cleanup on unmount
    return () => {
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
      }
      
      // Stop navigation if active
      if (locationWatchId) {
        googleMapsService.clearLocationWatch(locationWatchId);
      }
    };
  }, [mapRef]);
  
  // Use current location as origin
  const useCurrentLocation = async () => {
    try {
      const position = await googleMapsService.getCurrentLocation();
      
      // Get address for the location
      const address = await googleMapsService.reverseGeocode(position);
      
      setOrigin(address);
      setCurrentLocation(position);
      
      // Add user marker
      if (mapRef.current) {
        // Remove existing marker if any
        if (userMarkerRef.current) {
          userMarkerRef.current.setMap(null);
        }
        
        // Create new marker
        userMarkerRef.current = new window.google.maps.Marker({
          position,
          map: mapRef.current,
          icon: {
            url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
          },
          title: 'Your Location'
        });
        
        // Center map on user location
        mapRef.current.setCenter(position);
        mapRef.current.setZoom(15);
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      setRouteError('Could not access your location. Please check your browser permissions.');
    }
  };
  
  // Swap origin and destination
  const swapLocations = () => {
    setOrigin(destination);
    setDestination(origin);
  };
  
  // Add waypoint
  const addWaypoint = () => {
    if (!newWaypoint) return;
    
    setWaypoints([...waypoints, newWaypoint]);
    setNewWaypoint('');
    
    // Focus back on input
    if (waypointInputRef.current) {
      waypointInputRef.current.focus();
    }
  };
  
  // Remove waypoint
  const removeWaypoint = (index) => {
    const updatedWaypoints = [...waypoints];
    updatedWaypoints.splice(index, 1);
    setWaypoints(updatedWaypoints);
  };
  
  // Calculate route
  const calculateRoute = async () => {
    if (!origin || !destination) {
      setRouteError('Please enter both origin and destination.');
      return;
    }
    
    try {
      setIsCalculating(true);
      setRouteError(null);
      
      // Format waypoints for the API
      const formattedWaypoints = waypoints.map(waypoint => ({
        location: waypoint,
        stopover: true
      }));
      
      // Calculate route
      const result = await googleMapsService.calculateRoute(
        origin, 
        destination, 
        travelMode, 
        formattedWaypoints,
        true // optimize waypoints
      );
      
      // Update route state
      setRoute(result);
      
      // Display route on map
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setDirections(result);
      }
      
      // Calculate estimated arrival time
      if (result.routes && result.routes[0] && result.routes[0].legs) {
        let totalDuration = 0;
        result.routes[0].legs.forEach(leg => {
          totalDuration += leg.duration.value; // duration in seconds
        });
        
        const now = new Date();
        const arrivalTime = new Date(now.getTime() + totalDuration * 1000);
        
        setEstimatedArrival(arrivalTime);
      }
      
      // Save locations to recent list
      saveToRecentLocations(origin, destination);
      
      // Call onRouteCalculated callback if provided
      if (onRouteCalculated) {
        onRouteCalculated(result);
      }
      
      setIsCalculating(false);
    } catch (error) {
      console.error('Error calculating route:', error);
      setRouteError('Could not calculate route. Please check your inputs and try again.');
      setIsCalculating(false);
    }
  };
  
  // Save to recent locations
  const saveToRecentLocations = (origin, destination) => {
    // Create new entries
    const originEntry = { type: 'origin', address: origin, timestamp: new Date().toISOString() };
    const destEntry = { type: 'destination', address: destination, timestamp: new Date().toISOString() };
    
    // Add to recent locations if not already present
    const updatedLocations = [...recentLocations];
    
    // Check if origin already exists
    const originExists = updatedLocations.some(loc => 
      loc.type === 'origin' && loc.address === origin
    );
    
    // Check if destination already exists
    const destExists = updatedLocations.some(loc => 
      loc.type === 'destination' && loc.address === destination
    );
    
    // Add if not exists
    if (!originExists) {
      updatedLocations.unshift(originEntry);
    }
    
    if (!destExists) {
      updatedLocations.unshift(destEntry);
    }
    
    // Limit to 10 recent locations
    const limitedLocations = updatedLocations.slice(0, 10);
    
    // Update state and localStorage
    setRecentLocations(limitedLocations);
    localStorage.setItem('recentLocations', JSON.stringify(limitedLocations));
  };
  
  // Use recent location
  const useRecentLocation = (location, type) => {
    if (type === 'origin') {
      setOrigin(location);
    } else {
      setDestination(location);
    }
  };
  
  // Start navigation
  const startNavigation = async () => {
    if (!route) {
      setNavigationError('Please calculate a route first.');
      return;
    }
    
    try {
      setIsNavigating(true);
      setNavigationError(null);
      
      // Get current location
      const position = await googleMapsService.getCurrentLocation();
      setCurrentLocation(position);
      
      // Start watching user location
      const watchId = googleMapsService.watchUserLocation(
        // Success callback
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          setCurrentLocation(newLocation);
          
          // Update user marker position
          if (userMarkerRef.current) {
            userMarkerRef.current.setPosition(newLocation);
          } else if (mapRef.current) {
            userMarkerRef.current = new window.google.maps.Marker({
              position: newLocation,
              map: mapRef.current,
              icon: {
                url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
              },
              title: 'Your Location'
            });
          }
          
          // Center map on user location
          if (mapRef.current) {
            mapRef.current.setCenter(newLocation);
          }
          
          // Check if user is on route
          if (route && route.routes && route.routes[0]) {
            // Get next navigation instruction
            const instruction = googleMapsService.getNextNavigationInstruction(
              newLocation,
              route.routes[0]
            );
            
            if (instruction) {
              setCurrentStep(instruction);
              
              // Calculate progress
              if (route.routes[0].legs && route.routes[0].legs[0]) {
                const leg = route.routes[0].legs[0];
                const totalDistance = leg.distance.value; // in meters
                const remainingDist = instruction.distanceToDestination || 0;
                const progress = Math.min(100, Math.max(0, ((totalDistance - remainingDist) / totalDistance) * 100));
                
                setNavigationProgress(progress);
                setRemainingDistance(remainingDist);
                setRemainingTime(instruction.timeToDestination);
              }
            }
          }
        },
        // Error callback
        (error) => {
          console.error('Error watching location:', error);
          setNavigationError('Could not track your location. Please check your browser permissions.');
          stopNavigation();
        },
        // Options
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 5000
        }
      );
      
      setLocationWatchId(watchId);
    } catch (error) {
      console.error('Error starting navigation:', error);
      setNavigationError('Could not start navigation. Please try again.');
      setIsNavigating(false);
    }
  };
  
  // Stop navigation
  const stopNavigation = () => {
    if (locationWatchId) {
      googleMapsService.clearLocationWatch(locationWatchId);
      setLocationWatchId(null);
    }
    
    setIsNavigating(false);
    setCurrentStep(null);
    setNavigationProgress(0);
  };
  
  // Format time for display
  const formatTime = (date) => {
    if (!date) return '';
    
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
  };
  
  // Format distance for display
  const formatDistance = (meters) => {
    if (!meters) return '';
    
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    } else {
      return `${(meters / 1000).toFixed(1)} km`;
    }
  };
  
  // Get arrow icon based on maneuver
  const getManeuverIcon = (maneuver) => {
    switch (maneuver) {
      case 'turn-right':
        return <FaArrowRight />;
      case 'turn-left':
        return <FaArrowLeft />;
      case 'straight':
        return <FaArrowUp />;
      case 'roundabout-right':
      case 'roundabout-left':
        return <FaArrowRight className="rotate-45" />;
      case 'uturn-right':
      case 'uturn-left':
        return <FaArrowDown />;
      default:
        return <FaDirections />;
    }
  };
  
  // Get travel mode icon
  const getTravelModeIcon = (mode) => {
    switch (mode) {
      case 'DRIVING':
        return <FaCar />;
      case 'WALKING':
        return <FaWalking />;
      case 'BICYCLING':
        return <FaBicycle />;
      case 'TRANSIT':
        return <FaBus />;
      default:
        return <FaCar />;
    }
  };
  
  return (
    <Box className="flex flex-col h-full">
      {/* Input Form */}
      <Paper className="p-4 mb-4 shadow-sm">
        <Box className="mb-4">
          <Typography variant="h6" className="font-bold mb-2">
            Plan Your Route
          </Typography>
          
          <Box className="flex items-center mb-3">
            <TextField
              ref={originInputRef}
              label="Starting point"
              variant="outlined"
              fullWidth
              value={origin || ''}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Enter starting location"
              size="small"
              className="mr-2"
            />
            <IconButton 
              color="primary" 
              onClick={useCurrentLocation}
              title="Use current location"
            >
              <FaLocationArrow />
            </IconButton>
          </Box>
          
          {waypoints.length > 0 && (
            <Box className="mb-3">
              <Typography variant="body2" className="font-medium mb-1">
                Waypoints
              </Typography>
              
              <List dense disablePadding>
                {waypoints.map((waypoint, index) => (
                  <ListItem 
                    key={index}
                    secondaryAction={
                      <IconButton 
                        edge="end" 
                        size="small"
                        onClick={() => removeWaypoint(index)}
                      >
                        <FaTimes />
                      </IconButton>
                    }
                    disablePadding
                    className="mb-1"
                  >
                    <ListItemIcon className="min-w-0 mr-1">
                      <FaMapPin size={14} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={waypoint} 
                      primaryTypographyProps={{ 
                        variant: 'body2',
                        noWrap: true
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
          
          <Box className="flex items-center mb-3">
            <TextField
              ref={destinationInputRef}
              label="Destination"
              variant="outlined"
              fullWidth
              value={destination || ''}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Enter destination"
              size="small"
              className="mr-2"
            />
            <IconButton 
              color="primary" 
              onClick={swapLocations}
              title="Swap origin and destination"
            >
              <FaExchangeAlt />
            </IconButton>
          </Box>
          
          <Box className="flex items-center mb-3">
            <TextField
              ref={waypointInputRef}
              label="Add a stop"
              variant="outlined"
              fullWidth
              value={newWaypoint || ''}
              onChange={(e) => setNewWaypoint(e.target.value)}
              placeholder="Add a stop along the way"
              size="small"
              className="mr-2"
              onKeyPress={(e) => e.key === 'Enter' && addWaypoint()}
            />
            <Button 
              variant="outlined" 
              color="primary"
              onClick={addWaypoint}
              disabled={!newWaypoint}
              size="small"
            >
              Add
            </Button>
          </Box>
          
          <Box className="flex flex-wrap gap-2 mb-3">
            <Button
              variant={travelMode === 'DRIVING' ? 'contained' : 'outlined'}
              color="primary"
              startIcon={<FaCar />}
              onClick={() => setTravelMode('DRIVING')}
              size="small"
            >
              Drive
            </Button>
            <Button
              variant={travelMode === 'WALKING' ? 'contained' : 'outlined'}
              color="primary"
              startIcon={<FaWalking />}
              onClick={() => setTravelMode('WALKING')}
              size="small"
            >
              Walk
            </Button>
            <Button
              variant={travelMode === 'BICYCLING' ? 'contained' : 'outlined'}
              color="primary"
              startIcon={<FaBicycle />}
              onClick={() => setTravelMode('BICYCLING')}
              size="small"
            >
              Bike
            </Button>
            <Button
              variant={travelMode === 'TRANSIT' ? 'contained' : 'outlined'}
              color="primary"
              startIcon={<FaBus />}
              onClick={() => setTravelMode('TRANSIT')}
              size="small"
            >
              Transit
            </Button>
          </Box>
          
          {/* Recent Locations */}
          {recentLocations.length > 0 && (
            <Box className="mb-3">
              <Typography variant="body2" className="font-medium mb-1">
                Recent Locations
              </Typography>
              
              <Box className="flex flex-wrap gap-1">
                {recentLocations.slice(0, 5).map((location, index) => (
                  <Chip
                    key={index}
                    label={location.address.length > 20 ? location.address.substring(0, 20) + '...' : location.address}
                    size="small"
                    icon={location.type === 'origin' ? <FaMapMarkerAlt /> : <FaDirections />}
                    onClick={() => useRecentLocation(location.address, location.type)}
                    variant="outlined"
                    color="primary"
                  />
                ))}
              </Box>
            </Box>
          )}
          
          <Button
            variant="contained"
            color="primary"
            startIcon={<FaRoute />}
            onClick={calculateRoute}
            disabled={isCalculating || !origin || !destination}
            fullWidth
          >
            {isCalculating ? 'Calculating...' : 'Get Directions'}
          </Button>
          
          {routeError && (
            <Alert severity="error" className="mt-2">
              {routeError}
            </Alert>
          )}
        </Box>
      </Paper>
      
      {/* Route Information */}
      {route && route.routes && route.routes[0] && (
        <Paper className="p-4 mb-4 shadow-sm">
          <Box className="flex justify-between items-center mb-2">
            <Typography variant="h6" className="font-bold">
              Route Information
            </Typography>
            <IconButton 
              size="small"
              onClick={() => setShowRouteDetails(!showRouteDetails)}
            >
              {showRouteDetails ? <FaArrowUp /> : <FaArrowDown />}
            </IconButton>
          </Box>
          
          <Box className="flex items-center mb-2">
            {getTravelModeIcon(travelMode)}
            <Typography variant="body1" className="ml-2 font-medium">
              {route.routes[0].summary}
            </Typography>
          </Box>
          
          <Box className="flex items-center gap-4 mb-2">
            <Box className="flex items-center">
              <FaRoad className="mr-1" />
              <Typography variant="body1">
                {route.routes[0].legs[0].distance.text}
              </Typography>
            </Box>
            
            <Box className="flex items-center">
              <FaStopwatch className="mr-1" />
              <Typography variant="body1">
                {route.routes[0].legs[0].duration.text}
              </Typography>
            </Box>
            
            {estimatedArrival && (
              <Box className="flex items-center">
                <FaTrafficLight className="mr-1" />
                <Typography variant="body1">
                  Arrive by {formatTime(estimatedArrival)}
                </Typography>
              </Box>
            )}
          </Box>
          
          <Box className="flex gap-2 mb-2">
            <Button
              variant="contained"
              color="primary"
              startIcon={isNavigating ? <FaStop /> : <FaPlay />}
              onClick={isNavigating ? stopNavigation : startNavigation}
              fullWidth
            >
              {isNavigating ? 'Stop Navigation' : 'Start Navigation'}
            </Button>
          </Box>
          
          {navigationError && (
            <Alert severity="error" className="mb-2">
              {navigationError}
            </Alert>
          )}
          
          <Collapse in={showRouteDetails}>
            <Divider className="my-2" />
            
            <Typography variant="subtitle2" className="font-bold mb-1">
              Turn-by-Turn Directions
            </Typography>
            
            <List dense className="max-h-60 overflow-y-auto">
              {route && route.routes && route.routes[0] && route.routes[0].legs && 
                route.routes[0].legs[0].steps.map((step, index) => (
                  <ListItem 
                    key={index}
                    className={currentStep && currentStep.stepIndex === index ? 'bg-blue-50' : ''}
                  >
                    <ListItemIcon>
                      {getManeuverIcon(step.maneuver || '')}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <span dangerouslySetInnerHTML={{ __html: step.instructions }} />
                      }
                      secondary={
                        <Box className="flex items-center gap-2 mt-1">
                          <Typography variant="caption" color="textSecondary">
                            {step.distance.text}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {step.duration.text}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
            </List>
          </Collapse>
        </Paper>
      )}
      
      {/* Navigation Panel */}
      {isNavigating && currentStep && (
        <Paper className="p-4 shadow-sm">
          <Typography variant="h6" className="font-bold mb-2">
            Navigation
          </Typography>
          
          <Box className="flex justify-between items-center mb-2">
            <IconButton 
              size="small"
              onClick={() => setShowNavigationInstructions(!showNavigationInstructions)}
            >
              {showNavigationInstructions ? <FaArrowUp /> : <FaArrowDown />}
            </IconButton>
            
            <Typography variant="body2" color="textSecondary">
              {remainingDistance && `${formatDistance(remainingDistance)} remaining`}
            </Typography>
          </Box>
          
          <Card className="mb-3 bg-blue-50">
            <CardContent>
              <Box className="flex items-center mb-2">
                {getManeuverIcon(currentStep.maneuver || '')}
                <Typography variant="h6" className="ml-2 font-bold">
                  {currentStep.instruction ? (
                    <span dangerouslySetInnerHTML={{ __html: currentStep.instruction }} />
                  ) : (
                    'Follow the route'
                  )}
                </Typography>
              </Box>
              
              <Box className="flex items-center gap-4">
                <Typography variant="body2">
                  {currentStep.distance}
                </Typography>
                
                <Typography variant="body2">
                  {currentStep.duration}
                </Typography>
              </Box>
            </CardContent>
          </Card>
          
          <Collapse in={showNavigationInstructions}>
            <Typography variant="subtitle2" className="font-bold mb-1">
              Upcoming Steps
            </Typography>
            
            <List dense className="max-h-40 overflow-y-auto">
              {route && route.routes && route.routes[0] && route.routes[0].legs && 
                route.routes[0].legs[0].steps.slice(currentStep.stepIndex + 1, currentStep.stepIndex + 4).map((step, index) => (
                  <ListItem key={`upcoming-${index}`}>
                    <ListItemIcon>
                      {getManeuverIcon(step.maneuver || '')}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <span dangerouslySetInnerHTML={{ __html: step.instructions }} />
                      }
                      secondary={
                        <Box className="flex items-center gap-2 mt-1">
                          <Typography variant="caption" color="textSecondary">
                            {step.distance.text}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
            </List>
          </Collapse>
        </Paper>
      )}
    </Box>
  );
};

export default Directions;
