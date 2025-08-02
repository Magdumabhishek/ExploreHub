import React, { useEffect, useRef } from 'react';
import { Box, CircularProgress, Typography, Paper, Divider, IconButton } from '@mui/material';
import { FaDirections, FaLocationArrow, FaWalking, FaBiking, FaCar, FaBus } from 'react-icons/fa';
import { useSelector, useDispatch } from 'react-redux';

const MapView = ({ 
  location, 
  isLoading = false, 
  mapOptions = {}, 
  onPlaceSelect 
}) => {
  const dispatch = useDispatch();

  const { 
    userLocation, 
    route, 
    travelMode, 
    isRouting, 
    error, 
    searchResults: places 
  } = useSelector(state => state.places);

  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const markersRef = useRef([]);
  const infoWindowsRef = useRef([]);
  const directionsRendererRef = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (!window.google || !mapContainerRef.current) return;

    const defaultOptions = {
      center: { lat: 20, lng: 0 },
      zoom: 2,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
      zoomControl: true,
      styles: [{
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }]
      }]
    };

    const mergedOptions = { ...defaultOptions, ...mapOptions };

    mapRef.current = new window.google.maps.Map(mapContainerRef.current, mergedOptions);

    directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
      map: mapRef.current,
      suppressMarkers: false,
      preserveViewport: false,
    });

  }, []);

  // Handle places changes
// Zoom & Center Map when location or places change
useEffect(() => {
  if (!window.google || !mapRef.current) return;

  if (places.length > 0) {
    const bounds = new window.google.maps.LatLngBounds();

    places.forEach(place => {
      bounds.extend(new window.google.maps.LatLng(place.location.lat, place.location.lng));
    });

    mapRef.current.fitBounds(bounds);  // Auto zoom & center on places
  } else if(location) {
    mapRef.current.setCenter({
      lat: location.lat,
      lng: location.lng
    });
    // mapRef.current.setZoom(0); // Or whatever zoom level you want
  }
}, [places, location]);


// Handle places markers
useEffect(() => {
  if (!window.google || !mapRef.current) return;

  // Clear old markers
  markersRef.current.forEach(marker => marker.setMap(null));
  markersRef.current = [];

  // Add new markers
  places.forEach(place => {
    const marker = new window.google.maps.Marker({
      position: { lat: place.location.lat, lng: place.location.lng },
      map: mapRef.current,
      title: place.name,
    });

    marker.addListener('click', () => {
      if (onPlaceSelect) {
        onPlaceSelect(place);
      }
    });

    markersRef.current.push(marker);
  });
}, [places, onPlaceSelect]);


  return (
    <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
      {isLoading && (
        <CircularProgress
          size={50}
          sx={{ position: 'absolute', top: '50%', left: '50%', marginTop: '-25px', marginLeft: '-25px' }}
        />
      )}

      <Box ref={mapContainerRef} sx={{ width: '100%', height: '100%' }} />
    </Box>
  );
};

export default MapView;
