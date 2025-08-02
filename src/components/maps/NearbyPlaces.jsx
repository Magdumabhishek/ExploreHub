import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, CircularProgress, Button, Chip, Rating } from '@mui/material';
import { FaMapMarkerAlt, FaDirections, FaExternalLinkAlt, FaWalking, FaCar, FaBus } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { googleMapsService } from '../../services/googleMapsService';

/**
 * NearbyPlaces component for displaying places near a specific location
 * @param {Object} props Component props
 * @param {Object} props.location {lat, lng} object for the center location
 * @param {string} props.placeId Google Place ID of the center location
 * @param {string} props.placeName Name of the center location
 * @param {string} props.type Type of places to search for (e.g., 'restaurant', 'tourist_attraction')
 * @param {number} props.radius Search radius in meters (default: 1500)
 * @param {boolean} props.isLoading Whether data is still loading
 */
const NearbyPlaces = ({ 
  location, 
  placeId, 
  placeName,
  type = 'tourist_attraction',
  radius = 1500,
  isLoading = false 
}) => {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedType, setSelectedType] = useState(type);
  
  const placeTypes = [
    { value: 'tourist_attraction', label: 'Attractions' },
    { value: 'restaurant', label: 'Restaurants' },
    { value: 'lodging', label: 'Hotels' },
    { value: 'shopping_mall', label: 'Shopping' },
    { value: 'cafe', label: 'Cafes' },
    { value: 'bar', label: 'Bars' }
  ];
  
  // Fetch nearby places from Google Places API
  useEffect(() => {
    const fetchNearbyPlaces = async () => {
      if ((!location && !placeId) || isLoading) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        
        let nearbyPlaces;
        
        if (placeId) {
          // If we have a place ID, use it to find nearby places
          nearbyPlaces = await googleMapsService.getNearbyPlaces(
            null, 
            radius, 
            selectedType, 
            placeId
          );
        } else if (location) {
          // Otherwise use coordinates
          nearbyPlaces = await googleMapsService.getNearbyPlaces(
            location, 
            radius, 
            selectedType
          );
        }
        
        if (nearbyPlaces && nearbyPlaces.length > 0) {
          // Sort places by rating (highest first)
          const sortedPlaces = nearbyPlaces.sort((a, b) => 
            (b.rating || 0) - (a.rating || 0)
          );
          
          setPlaces(sortedPlaces);
        } else {
          setPlaces([]);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching nearby places:', error);
        setError('Failed to fetch nearby places. Please try again later.');
        setLoading(false);
      }
    };
    
    fetchNearbyPlaces();
  }, [location, placeId, selectedType, radius, isLoading]);
  
  // Handle type change
  const handleTypeChange = (newType) => {
    setSelectedType(newType);
  };
  
  // Get directions to a place
  const getDirections = (destPlaceId) => {
    if (!destPlaceId) return;
    
    let origin = '';
    let destination = `place_id:${destPlaceId}`;
    
    if (placeId) {
      origin = `place_id:${placeId}`;
    } else if (location) {
      origin = `${location.lat},${location.lng}`;
    }
    
    window.open(
      `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`,
      '_blank'
    );
  };
  
  // Format distance
  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${meters} m`;
    } else {
      return `${(meters / 1000).toFixed(1)} km`;
    }
  };
  
  // Calculate travel time (estimation)
  const calculateTravelTime = (meters, mode = 'driving') => {
    // Average speeds in meters per minute
    const speeds = {
      walking: 83,      // 5 km/h
      driving: 500,     // 30 km/h (urban)
      transit: 333      // 20 km/h (bus/tram)
    };
    
    const speed = speeds[mode] || speeds.driving;
    const minutes = Math.ceil(meters / speed);
    
    if (minutes < 60) {
      return `${minutes} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return `${hours} h ${remainingMinutes > 0 ? remainingMinutes + ' min' : ''}`;
    }
  };
  
  // Render loading state
  if (isLoading || loading) {
    return (
      <Box className="flex items-center justify-center w-full py-8">
        <CircularProgress />
      </Box>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <Box className="w-full py-4">
        <Typography color="error" gutterBottom>
          {error}
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box className="space-y-4">
      {/* Place type filter */}
      <Box className="flex flex-wrap gap-2 mb-4">
        {placeTypes.map((type) => (
          <Chip 
            key={type.value}
            label={type.label}
            onClick={() => handleTypeChange(type.value)}
            color={selectedType === type.value ? 'primary' : 'default'}
            variant={selectedType === type.value ? 'filled' : 'outlined'}
          />
        ))}
      </Box>
      
      {/* Results count */}
      <Typography variant="subtitle1" color="textSecondary" className="mb-4">
        {places.length === 0 
          ? `No ${selectedType.replace('_', ' ')} found nearby` 
          : `Found ${places.length} ${selectedType.replace('_', ' ')}s near ${placeName || 'this location'}`
        }
      </Typography>
      
      {/* Places grid */}
      {places.length > 0 && (
        <Grid container spacing={3}>
          {places.map((place) => (
            <Grid item xs={12} sm={6} md={4} key={place.place_id}>
              <Paper className="rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow h-full flex flex-col">
                {/* Place image */}
                <Box className="relative">
                  {place.photos && place.photos.length > 0 ? (
                    <img 
                      src={place.photos[0].getUrl ? place.photos[0].getUrl() : `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${place.photos[0].photo_reference}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`}
                      alt={place.name}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <img 
                      src={`https://source.unsplash.com/random/400x200?${selectedType}`}
                      alt={place.name}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  
                  {/* Distance badge */}
                  {place.distance && (
                    <Chip 
                      label={formatDistance(place.distance)}
                      size="small"
                      className="absolute top-2 right-2 bg-white"
                    />
                  )}
                </Box>
                
                <Box className="p-4 flex-grow flex flex-col">
                  <Typography variant="h6" className="font-bold mb-1 line-clamp-2">
                    {place.name}
                  </Typography>
                  
                  {/* Rating */}
                  <Box className="flex items-center mb-2">
                    {place.rating && (
                      <>
                        <Rating 
                          value={place.rating} 
                          precision={0.1} 
                          readOnly 
                          size="small" 
                        />
                        <Typography variant="body2" className="ml-1">
                          {place.rating}
                          {place.user_ratings_total && (
                            <span className="text-gray-500 text-xs ml-1">
                              ({place.user_ratings_total})
                            </span>
                          )}
                        </Typography>
                      </>
                    )}
                  </Box>
                  
                  {/* Address */}
                  {place.vicinity && (
                    <Box className="flex items-start mb-3">
                      <FaMapMarkerAlt className="text-gray-500 mt-1 mr-2 flex-shrink-0" />
                      <Typography variant="body2" color="textSecondary" className="line-clamp-2">
                        {place.vicinity}
                      </Typography>
                    </Box>
                  )}
                  
                  {/* Travel times */}
                  {place.distance && (
                    <Box className="grid grid-cols-3 gap-2 mb-3">
                      <Box className="flex flex-col items-center text-center">
                        <FaWalking className="text-gray-600 mb-1" />
                        <Typography variant="caption">
                          {calculateTravelTime(place.distance, 'walking')}
                        </Typography>
                      </Box>
                      <Box className="flex flex-col items-center text-center">
                        <FaCar className="text-gray-600 mb-1" />
                        <Typography variant="caption">
                          {calculateTravelTime(place.distance, 'driving')}
                        </Typography>
                      </Box>
                      <Box className="flex flex-col items-center text-center">
                        <FaBus className="text-gray-600 mb-1" />
                        <Typography variant="caption">
                          {calculateTravelTime(place.distance, 'transit')}
                        </Typography>
                      </Box>
                    </Box>
                  )}
                  
                  {/* Place types */}
                  {place.types && place.types.length > 0 && (
                    <Box className="flex flex-wrap gap-1 mb-3">
                      {place.types.slice(0, 3).map((type, index) => (
                        <Chip 
                          key={index}
                          label={type.replace('_', ' ')}
                          size="small"
                          variant="outlined"
                          className="capitalize"
                        />
                      ))}
                    </Box>
                  )}
                  
                  {/* Action buttons */}
                  <Box className="flex gap-2 mt-auto pt-2">
                    <Button 
                      variant="outlined" 
                      color="primary" 
                      size="small"
                      startIcon={<FaDirections />}
                      onClick={() => getDirections(place.place_id)}
                      fullWidth
                    >
                      Directions
                    </Button>
                    
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      startIcon={<FaExternalLinkAlt />}
                      component={Link}
                      to={`/place/${place.place_id}`}
                      fullWidth
                    >
                      Details
                    </Button>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
      
      {/* No results */}
      {places.length === 0 && !loading && (
        <Box className="text-center py-8 bg-gray-50 rounded-lg">
          <Typography variant="body1" gutterBottom>
            No {selectedType.replace('_', ' ')}s found near this location.
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Try selecting a different category or increasing the search radius.
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default NearbyPlaces;
