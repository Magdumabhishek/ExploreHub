import React, { useEffect, useRef, useState } from 'react';
import { Box, CircularProgress, Typography, Button } from '@mui/material';
import { Loader } from '@googlemaps/js-api-loader';

// Get Google Maps API key from environment variables
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

/**
 * StreetView component for displaying Google Street View panorama
 * @param {Object} props Component props
 * @param {Object} props.position {lat, lng} object for the street view
 * @param {string} props.placeId Optional Google Place ID
 * @param {number} props.heading Initial camera heading in degrees
 * @param {number} props.pitch Initial camera pitch in degrees
 * @param {number} props.zoom Initial zoom level
 * @param {boolean} props.isLoading Whether data is still loading
 */
const StreetView = ({ 
  position, 
  placeId, 
  heading = 0, 
  pitch = 0, 
  zoom = 1,
  isLoading = false 
}) => {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [google, setGoogle] = useState(null);
  const [panoramaAvailable, setPanoramaAvailable] = useState(true);
  
  const streetViewRef = useRef(null);
  const panoramaRef = useRef(null);
  
  // Load Google Maps API
  useEffect(() => {
    const loadGoogleMapsApi = async () => {
      try {
        // Check if API key is missing
        if (!GOOGLE_MAPS_API_KEY) {
          console.warn('Google Maps API key is missing. Street View functionality will be limited.');
          setError('Google Maps API key is missing. Please add it to your environment variables.');
          return;
        }
        
        // Create a loader instance with API key and libraries
        const loader = new Loader({
          apiKey: GOOGLE_MAPS_API_KEY,
          version: 'weekly',
          libraries: ['places'],
          language: 'en',
        });
        
        // Load the Google Maps API
        const googleInstance = await loader.load();
        setGoogle(googleInstance);
        setMapLoaded(true);
      } catch (error) {
        console.error('Error loading Google Maps API:', error);
        setError('Failed to load Google Maps API. Please check your API key and internet connection.');
      }
    };
    
    loadGoogleMapsApi();
  }, []);
  
  // Initialize Street View when Google Maps API is loaded
  useEffect(() => {
    if (!google || !mapLoaded || !streetViewRef.current || !position) return;
    
    try {
      // Create a StreetViewService to check for panorama availability
      const streetViewService = new google.maps.StreetViewService();
      
      // Define panorama options
      const panoramaOptions = {
        position: position,
        pov: {
          heading: heading,
          pitch: pitch
        },
        zoom: zoom,
        addressControl: true,
        fullscreenControl: true,
        linksControl: true,
        panControl: true,
        enableCloseButton: false,
        motionTracking: false,
        motionTrackingControl: false,
        showRoadLabels: true,
        visible: true
      };
      
      // Create the panorama
      panoramaRef.current = new google.maps.StreetViewPanorama(
        streetViewRef.current,
        panoramaOptions
      );
      
      // Check if Street View is available at this location
      if (placeId) {
        // If we have a place ID, use it
        streetViewService.getPanorama({ placeId }, (data, status) => {
          if (status !== 'OK') {
            console.warn('Street View not available for this place');
            setPanoramaAvailable(false);
          }
        });
      } else {
        // Otherwise use the position
        streetViewService.getPanorama(
          { location: position, radius: 50 },
          (data, status) => {
            if (status !== 'OK') {
              console.warn('Street View not available at this location');
              setPanoramaAvailable(false);
            }
          }
        );
      }
    } catch (error) {
      console.error('Error initializing Street View:', error);
      setError('Failed to initialize Street View. Please try again later.');
    }
  }, [google, mapLoaded, position, placeId, heading, pitch, zoom]);
  
  // Render loading state
  if (isLoading) {
    return (
      <Box className="flex items-center justify-center w-full h-64 bg-gray-100 rounded-lg">
        <CircularProgress />
      </Box>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <Box className="flex flex-col items-center justify-center w-full h-64 bg-gray-100 rounded-lg p-4">
        <Typography variant="h6" color="error" gutterBottom>
          {error}
        </Typography>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </Box>
    );
  }
  
  // Render no panorama available state
  if (!panoramaAvailable && mapLoaded) {
    return (
      <Box className="flex flex-col items-center justify-center w-full h-64 bg-gray-100 rounded-lg p-4">
        <Typography variant="h6" gutterBottom>
          Street View is not available at this location
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Try visiting the location on Google Maps for more options
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box  className="w-full h-64 rounded-lg overflow-hidden">
      <div style={{width:"20rem"}} ref={streetViewRef} className="w-full h-full" />
    </Box>
  );
};

export default StreetView;
