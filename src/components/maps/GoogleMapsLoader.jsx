import React, { useEffect, useState } from 'react';
import { LoadScript } from '@react-google-maps/api';
import { CircularProgress, Box, Typography } from '@mui/material';

// Get Google Maps API key from environment variables
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const libraries = ['places'];

// Global flag to track if Google Maps API is already loaded
const isGoogleMapsLoaded = () => {
  return typeof window !== 'undefined' && window.google && window.google.maps;
};

const GoogleMapsLoader = ({ children }) => {
  const [loadError, setLoadError] = useState(null);
  const [apiLoaded, setApiLoaded] = useState(isGoogleMapsLoaded());

  useEffect(() => {
    // If Google Maps is already loaded, skip the LoadScript component
    if (isGoogleMapsLoaded()) {
      setApiLoaded(true);
    }
  }, []);

  const handleLoadError = (error) => {
    console.error('Error loading Google Maps API:', error);
    setLoadError(error);
  };

  if (loadError) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', p: 3 }}>
        <Typography variant="h6" color="error" gutterBottom>
          Failed to load Google Maps
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Please check your internet connection and try again.
        </Typography>
      </Box>
    );
  }

  // If API is already loaded, render children directly
  if (apiLoaded) {
    return <>{children}</>;
  }

  return (
    <LoadScript
      googleMapsApiKey={GOOGLE_MAPS_API_KEY}
      libraries={libraries}
      onError={handleLoadError}
      onLoad={() => setApiLoaded(true)}
      loadingElement={
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', p: 3 }}>
          <CircularProgress />
        </Box>
      }
    >
      {children}
    </LoadScript>
  );
};

export default GoogleMapsLoader;
