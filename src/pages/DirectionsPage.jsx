import React, { useState, useRef, useEffect } from 'react';
import { 
  Box, 
  Grid, 
  Paper, 
  Typography, 
  CircularProgress,
  useMediaQuery,
  Drawer,
  IconButton,
  Fab
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { FaDirections, FaExpand, FaCompress, FaArrowLeft } from 'react-icons/fa';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { googleMapsService } from '../services/googleMapsService';
import Directions from '../components/maps/Directions';

const DirectionsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  // Get origin and destination from URL params if available
  const originParam = searchParams.get('origin');
  const destinationParam = searchParams.get('destination');
  
  // State for map and directions
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);
  const [route, setRoute] = useState(null);
  const [error, setError] = useState(null);
  
  // Refs
  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  
  // Initialize Google Map
  useEffect(() => {
    const initMap = () => {
      if (!window.google || !mapRef.current) return;
      
      try {
        // Create map instance
        const map = new window.google.maps.Map(mapRef.current, {
          center: { lat: 40.7128, lng: -74.0060 }, // Default to NYC
          zoom: 12,
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: false,
          mapTypeControlOptions: {
            position: window.google.maps.ControlPosition.TOP_RIGHT
          },
          zoomControl: true,
          zoomControlOptions: {
            position: window.google.maps.ControlPosition.RIGHT_TOP
          }
        });
        
        googleMapRef.current = map;
        setMapLoaded(true);
        
        // Try to center map on user's location
        googleMapsService.getCurrentLocation()
          .then(position => {
            map.setCenter(position);
          })
          .catch(error => {
            console.warn('Could not get user location:', error);
          });
      } catch (error) {
        console.error('Error initializing map:', error);
        setError('Failed to initialize map. Please try again later.');
      }
    };
    
    // Load Google Maps API if not already loaded
    if (!window.google || !window.google.maps) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places,geometry,drawing`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
      
      return () => {
        document.head.removeChild(script);
      };
    } else {
      initMap();
    }
  }, []);
  
  // Handle route calculation
  const handleRouteCalculated = (routeResult) => {
    setRoute(routeResult);
    
    // Fit map to route bounds
    if (googleMapRef.current && routeResult && routeResult.routes && routeResult.routes[0]) {
      const bounds = routeResult.routes[0].bounds;
      googleMapRef.current.fitBounds(bounds);
    }
  };
  
  // Toggle map fullscreen
  const toggleMapFullscreen = () => {
    setMapFullscreen(!mapFullscreen);
  };
  
  // Toggle directions drawer on mobile
  const toggleDrawer = () => {
    setDrawerOpen(!drawerOpen);
  };
  
  // Go back to previous page
  const handleGoBack = () => {
    navigate(-1);
  };
  
  return (
    <Box className="directions-page min-h-screen bg-gray-50">
      {/* Header */}
      <Box className="bg-white shadow-sm p-4">
        <Box className="container mx-auto flex items-center">
          <IconButton onClick={handleGoBack} className="mr-2">
            <FaArrowLeft />
          </IconButton>
          <Typography variant="h6" className="font-bold flex items-center">
            <FaDirections className="mr-2 text-primary-600" />
            Directions & Navigation
          </Typography>
        </Box>
      </Box>
      
      {/* Main content */}
      <Box className="container mx-auto py-4">
        <Grid container spacing={2}>
          {/* Directions panel - desktop */}
          {!isMobile && (
            <Grid item xs={12} md={4} lg={3} className={mapFullscreen ? 'hidden' : ''}>
              <Paper className="h-full overflow-y-auto" style={{ maxHeight: 'calc(100vh - 120px)' }}>
                <Directions 
                  mapRef={googleMapRef} 
                  onRouteCalculated={handleRouteCalculated}
                  initialOrigin={originParam}
                  initialDestination={destinationParam}
                />
              </Paper>
            </Grid>
          )}
          
          {/* Map */}
          <Grid item xs={12} md={mapFullscreen ? 12 : 8} lg={mapFullscreen ? 12 : 9}>
            <Paper className="relative">
              {/* Map container */}
              <Box 
                ref={mapRef} 
                className="w-full" 
                style={{ height: isMobile ? 'calc(100vh - 180px)' : 'calc(100vh - 120px)' }}
              >
                {!mapLoaded && (
                  <Box className="absolute inset-0 flex items-center justify-center bg-gray-100">
                    <CircularProgress />
                  </Box>
                )}
              </Box>
              
              {/* Fullscreen toggle */}
              <IconButton 
                className="absolute top-2 right-2 bg-white shadow-md z-10"
                onClick={toggleMapFullscreen}
              >
                {mapFullscreen ? <FaCompress /> : <FaExpand />}
              </IconButton>
              
              {/* Mobile drawer toggle */}
              {isMobile && (
                <Fab 
                  color="primary" 
                  className="absolute bottom-4 right-4 z-10"
                  onClick={toggleDrawer}
                >
                  <FaDirections />
                </Fab>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Box>
      
      {/* Mobile drawer for directions */}
      {isMobile && (
        <Drawer
          anchor="bottom"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          PaperProps={{
            style: {
              maxHeight: '70vh',
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16
            }
          }}
        >
          <Box className="p-2">
            <Directions 
              mapRef={googleMapRef} 
              onRouteCalculated={handleRouteCalculated}
              initialOrigin={originParam}
              initialDestination={destinationParam}
            />
          </Box>
        </Drawer>
      )}
    </Box>
  );
};

export default DirectionsPage;
