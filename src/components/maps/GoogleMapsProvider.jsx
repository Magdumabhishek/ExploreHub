import React, { createContext, useContext, useState, useEffect } from 'react';
import { CircularProgress, Box, Typography } from '@mui/material';

// Create context for Google Maps
export const GoogleMapsContext = createContext(null);

/**
 * Hook to use Google Maps context
 * @returns {Object} Google Maps context
 */
export const useGoogleMaps = () => {
  const context = useContext(GoogleMapsContext);
  if (!context) {
    throw new Error('useGoogleMaps must be used within a GoogleMapsProvider');
  }
  return context;
};

/**
 * GoogleMapsProvider component for loading Google Maps API and providing context
 * @param {Object} props Component props
 * @param {React.ReactNode} props.children Child components
 * @param {Array} props.libraries Google Maps libraries to load
 */
const GoogleMapsProvider = ({ 
  children, 
  libraries = ['places', 'geometry', 'drawing', 'visualization']
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [map, setMap] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);
  
  // Load Google Maps API
  useEffect(() => {
    // Skip if already loaded
    if (window.google && window.google.maps) {
      setIsLoaded(true);
      return;
    }
    
    // Get API key from environment variables
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      setLoadError('Google Maps API key is missing. Please check your environment variables.');
      return;
    }
    
    // Create script element
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=${libraries.join(',')}&v=weekly`;
    script.async = true;
    script.defer = true;
    
    // Handle script load
    script.onload = () => {
      setIsLoaded(true);
    };
    
    // Handle script error
    script.onerror = () => {
      setLoadError('Failed to load Google Maps API. Please check your internet connection and API key.');
      document.body.removeChild(script);
    };
    
    // Add script to document
    document.body.appendChild(script);
    
    // Clean up
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [libraries]);
  
  // Initialize map instance
  const initializeMap = (mapElement, options = {}) => {
    if (!isLoaded || !window.google) return null;
    
    const defaultOptions = {
      center: { lat: 37.7749, lng: -122.4194 }, // Default to San Francisco
      zoom: 12,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
      zoomControl: true,
      mapTypeId: window.google.maps.MapTypeId.ROADMAP
    };
    
    const mapOptions = { ...defaultOptions, ...options };
    const newMap = new window.google.maps.Map(mapElement, mapOptions);
    
    setMapInstance(newMap);
    return newMap;
  };
  
  // Create map context value
  const mapsContextValue = {
    isLoaded,
    loadError,
    google: isLoaded ? window.google : null,
    map: mapInstance,
    initializeMap
  };
  
  // Render loading or error state
  if (loadError) {
    return (
      <Box className="flex flex-col items-center justify-center p-8 text-center">
        <Typography variant="h6" color="error" gutterBottom>
          Error Loading Google Maps
        </Typography>
        <Typography variant="body1">
          {loadError}
        </Typography>
      </Box>
    );
  }
  
  if (!isLoaded) {
    return (
      <Box className="flex flex-col items-center justify-center p-8">
        <CircularProgress size={40} />
        <Typography variant="body1" className="mt-4">
          Loading Google Maps...
        </Typography>
      </Box>
    );
  }
  
  // Render children with context
  return (
    <GoogleMapsContext.Provider value={mapsContextValue}>
      {children}
    </GoogleMapsContext.Provider>
  );
};

export default GoogleMapsProvider;
