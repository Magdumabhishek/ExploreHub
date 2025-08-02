import React, { useState, useEffect } from 'react';
import { Box, Typography, Grid, Card, CardMedia, CardContent, CardActionArea, Chip, Rating, Skeleton, CircularProgress, Button, IconButton, Alert } from '@mui/material';
import { FaMapMarkerAlt, FaRegHeart, FaHeart, FaDirections } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { googleMapsService } from '../../services/googleMapsService';
import { loadGoogleMapsScript, isGoogleMapsLoaded } from '../../utils/scriptLoader';

/**
 * PopularDestinations component for displaying popular travel destinations
 * @param {Object} props Component props
 * @param {string} props.title Section title
 * @param {string} props.type Type of destinations to display (e.g., 'tourist_attraction', 'restaurant')
 * @param {string} props.location Optional location to search near
 * @param {number} props.count Number of destinations to display
 * @param {boolean} props.showRating Whether to show ratings
 * @param {boolean} props.showFavorite Whether to show favorite button
 * @param {Function} props.onDestinationClick Callback when a destination is clicked
 */
const PopularDestinations = ({
  title = 'Popular Destinations',
  type = 'tourist_attraction',
  location = null,
  count = 6,
  showRating = true,
  showFavorite = true,
  onDestinationClick = null
}) => {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const navigate = useNavigate();

  // Mock data to use as fallback
  const mockDestinations = [
    {
      place_id: 'mock-place-1',
      name: 'Mountain View',
      vicinity: 'California, USA',
      rating: 4.7,
      user_ratings_total: 1200,
      photos: [{ photo_reference: 'mock-photo-1' }],
      types: ['tourist_attraction', 'point_of_interest']
    },
    {
      place_id: 'mock-place-2',
      name: 'Beach Paradise',
      vicinity: 'Miami, Florida',
      rating: 4.5,
      user_ratings_total: 980,
      photos: [{ photo_reference: 'mock-photo-2' }],
      types: ['natural_feature', 'point_of_interest']
    },
    {
      place_id: 'mock-place-3',
      name: 'Historic Downtown',
      vicinity: 'Boston, Massachusetts',
      rating: 4.3,
      user_ratings_total: 1500,
      photos: [{ photo_reference: 'mock-photo-3' }],
      types: ['tourist_attraction', 'point_of_interest']
    },
    {
      place_id: 'mock-place-4',
      name: 'National Park',
      vicinity: 'Wyoming, USA',
      rating: 4.9,
      user_ratings_total: 2200,
      photos: [{ photo_reference: 'mock-photo-4' }],
      types: ['natural_feature', 'park']
    },
    {
      place_id: 'mock-place-5',
      name: 'Urban Center',
      vicinity: 'New York, USA',
      rating: 4.2,
      user_ratings_total: 3000,
      photos: [{ photo_reference: 'mock-photo-5' }],
      types: ['tourist_attraction', 'point_of_interest']
    },
    {
      place_id: 'mock-place-6',
      name: 'Cultural District',
      vicinity: 'San Francisco, California',
      rating: 4.6,
      user_ratings_total: 1800,
      photos: [{ photo_reference: 'mock-photo-6' }],
      types: ['tourist_attraction', 'point_of_interest']
    }
  ];

  // Default locations for popular destinations if no location is provided
  const defaultLocations = [
    { name: 'New York', coordinates: { lat: 40.7128, lng: -74.0060 } },
    { name: 'London', coordinates: { lat: 51.5074, lng: -0.1278 } },
    { name: 'Paris', coordinates: { lat: 48.8566, lng: 2.3522 } },
    { name: 'Tokyo', coordinates: { lat: 35.6762, lng: 139.6503 } },
    { name: 'Sydney', coordinates: { lat: -33.8688, lng: 151.2093 } },
    { name: 'Rome', coordinates: { lat: 41.9028, lng: 12.4964 } }
  ];

  // Load favorites from localStorage
  useEffect(() => {
    try {
      const savedFavorites = localStorage.getItem('favoriteDestinations');
      if (savedFavorites) {
        setFavorites(JSON.parse(savedFavorites));
      }
    } catch (error) {
      console.error('Error loading favorites from localStorage:', error);
    }
  }, []);

  // Check if Google Maps API is loaded
  useEffect(() => {
    const checkMapsLoaded = () => {
      if (isGoogleMapsLoaded()) {
        setMapsLoaded(true);
        return true;
      }
      return false;
    };

    // If already loaded, set state
    if (checkMapsLoaded()) return;

    // Otherwise try to load it
    const loadMapsApi = async () => {
      try {
        const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
        if (!apiKey) {
          console.error('Google Maps API key is missing');
          setError('API key is missing. Using mock data instead.');
          setDestinations(mockDestinations.slice(0, count));
          setLoading(false);
          return;
        }

        // Try to load the API using the scriptLoader utility
        await loadGoogleMapsScript(apiKey, ['places', 'geometry']);
        setMapsLoaded(true);
      } catch (error) {
        console.error('Failed to load Google Maps API:', error);
        setError('Could not load maps. Using mock data instead.');
        setDestinations(mockDestinations.slice(0, count));
        setLoading(false);
      }
    };
    
    loadMapsApi();
  }, [count]);

  // Fetch destinations when maps are loaded
  useEffect(() => {
    if (!mapsLoaded) return;
    
    const fetchDestinations = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let results = [];
        
        // If location is provided, search near that location
        if (location) {
          // If location is a string, geocode it
          if (typeof location === 'string') {
            try {
              const geocoded = await googleMapsService.geocodeAddress(location);
              if (geocoded) {
                const nearbyPlaces = await googleMapsService.getNearbyPlaces(
                  geocoded,
                  5000,
                  type
                );
                results = nearbyPlaces || [];
              }
            } catch (error) {
              console.error('Error geocoding location:', error);
              throw new Error('Failed to geocode location');
            }
          } 
          // If location is coordinates, use them directly
          else if (location.lat && location.lng) {
            try {
              const nearbyPlaces = await googleMapsService.getNearbyPlaces(
                location,
                5000,
                type
              );
              results = nearbyPlaces || [];
            } catch (error) {
              console.error('Error fetching nearby places:', error);
              throw new Error('Failed to fetch nearby places');
            }
          }
        } 
        // If no location is provided, fetch from default locations
        else {
          try {
            // Fetch from multiple default locations and combine results
            const promises = defaultLocations.map(loc => 
              googleMapsService.getNearbyPlaces(
                loc.coordinates,
                5000,
                type
              ).catch(() => [])
            );
            
            const allResults = await Promise.all(promises);
            results = allResults.flat().filter(Boolean);
            
            // Remove duplicates by place_id
            const uniqueResults = [];
            const seenIds = new Set();
            
            results.forEach(place => {
              if (place && place.place_id && !seenIds.has(place.place_id)) {
                seenIds.add(place.place_id);
                uniqueResults.push(place);
              }
            });
            
            results = uniqueResults;
          } catch (error) {
            console.error('Error fetching from default locations:', error);
            throw new Error('Failed to fetch destinations');
          }
        }
        
        // Sort by rating (highest first)
        results = results.filter(Boolean);
        results.sort((a, b) => ((b && b.rating) || 0) - ((a && a.rating) || 0));
        
        // Limit to requested count
        results = results.slice(0, count);
        
        if (results.length === 0) {
          // If no results, use mock data
          setDestinations(mockDestinations.slice(0, count));
          setError('No destinations found. Showing sample destinations instead.');
        } else {
          setDestinations(results);
        }
      } catch (error) {
        console.error('Error in fetchDestinations:', error);
        setError('Failed to load destinations. Showing sample destinations instead.');
        setDestinations(mockDestinations.slice(0, count));
      } finally {
        setLoading(false);
      }
    };
    
    fetchDestinations();
  }, [location, type, count, mapsLoaded]);
  
  // Toggle favorite status
  const toggleFavorite = (e, destination) => {
    e.stopPropagation();
    
    try {
      const isFavorite = favorites.some(fav => fav.place_id === destination.place_id);
      let newFavorites;
      
      if (isFavorite) {
        newFavorites = favorites.filter(fav => fav.place_id !== destination.place_id);
      } else {
        const newFavorite = {
          place_id: destination.place_id,
          name: destination.name,
          vicinity: destination.vicinity,
          rating: destination.rating,
          user_ratings_total: destination.user_ratings_total,
          geometry: destination.geometry,
          photos: destination.photos ? [{ photo_reference: destination.photos[0]?.photo_reference }] : [],
          types: destination.types
        };
        
        newFavorites = [...favorites, newFavorite];
      }
      
      setFavorites(newFavorites);
      localStorage.setItem('favoriteDestinations', JSON.stringify(newFavorites));
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };
  
  // Handle destination click
  const handleDestinationClick = (destination) => {
    if (onDestinationClick) {
      onDestinationClick(destination);
    } else {
      navigate(`/place/${destination.place_id}`);
    }
  };
  
  // Get photo URL for a destination
  const getPhotoUrl = (destination) => {
    if (!destination.photos || !destination.photos[0] || !destination.photos[0].photo_reference) {
      // Return a placeholder image if no photo is available
      return `https://via.placeholder.com/400x300?text=${encodeURIComponent(destination.name)}`;
    }
    
    // For mock data, return placeholder images
    if (destination.place_id.startsWith('mock-')) {
      return `https://source.unsplash.com/400x300/?${encodeURIComponent(destination.name.toLowerCase())}`;
    }
    
    try {
      return googleMapsService.getPhotoUrl(destination.photos[0].photo_reference, 400);
    } catch (error) {
      console.error('Error getting photo URL:', error);
      return `https://via.placeholder.com/400x300?text=${encodeURIComponent(destination.name)}`;
    }
  };
  
  // Render loading skeleton
  const renderSkeleton = () => (
    <Grid container spacing={3}>
      {Array.from(new Array(count)).map((_, index) => (
        <Grid item xs={12} sm={6} md={4} key={`skeleton-${index}`}>
          <Card className="h-full">
            <Skeleton variant="rectangular" height={200} />
            <CardContent>
              <Skeleton variant="text" height={30} width="80%" />
              <Skeleton variant="text" height={20} width="60%" />
              <Skeleton variant="text" height={20} width="40%" />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
  
  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" component="h2" fontWeight="bold">
          {title}
        </Typography>
        {destinations.length > 0 && (
          <Button 
            variant="outlined" 
            color="primary" 
            onClick={() => navigate('/explore')}
            size="small"
          >
            View All
          </Button>
        )}
      </Box>
      
      {error && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {loading ? (
        renderSkeleton()
      ) : (
        <Grid container spacing={3}>
          {destinations.map((destination) => {
            const isFavorite = favorites.some(fav => fav.place_id === destination.place_id);
            
            return (
              <Grid item xs={12} sm={6} md={4} key={destination.place_id}>
                <Card className="h-full transition-shadow hover:shadow-lg">
                  <CardActionArea onClick={() => handleDestinationClick(destination)}>
                    <CardMedia
                      component="img"
                      height="200"
                      image={getPhotoUrl(destination)}
                      alt={destination.name}
                    />
                    <CardContent>
                      <Typography variant="h6" component="h3" gutterBottom noWrap>
                        {destination.name}
                      </Typography>
                      
                      <Box display="flex" alignItems="center" mb={1}>
                        <FaMapMarkerAlt size={14} style={{ marginRight: 4 }} />
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {destination.vicinity || 'Location not available'}
                        </Typography>
                      </Box>
                      
                      {showRating && destination.rating && (
                        <Box display="flex" alignItems="center" mb={1}>
                          <Rating 
                            value={destination.rating} 
                            precision={0.5} 
                            size="small" 
                            readOnly 
                          />
                          <Typography variant="body2" color="text.secondary" ml={1}>
                            ({destination.user_ratings_total || 0})
                          </Typography>
                        </Box>
                      )}
                      
                      <Box display="flex" mt={2}>
                        {destination.types && destination.types.slice(0, 2).map(type => (
                          <Chip 
                            key={type} 
                            label={type.replace(/_/g, ' ')} 
                            size="small" 
                            sx={{ mr: 0.5, textTransform: 'capitalize' }} 
                          />
                        ))}
                      </Box>
                    </CardContent>
                  </CardActionArea>
                  
                  {showFavorite && (
                    <Box position="absolute" top={8} right={8}>
                      <IconButton 
                        onClick={(e) => toggleFavorite(e, destination)} 
                        sx={{ 
                          bgcolor: 'rgba(255, 255, 255, 0.8)', 
                          '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.9)' } 
                        }}
                        size="small"
                      >
                        {isFavorite ? (
                          <FaHeart color="#f44336" />
                        ) : (
                          <FaRegHeart />
                        )}
                      </IconButton>
                    </Box>
                  )}
                  
                  <Box position="absolute" bottom={8} right={8}>
                    <IconButton 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/directions?destination=${destination.place_id}`);
                      }} 
                      sx={{ 
                        bgcolor: 'rgba(255, 255, 255, 0.8)', 
                        '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.9)' } 
                      }}
                      size="small"
                      title="Get Directions"
                    >
                      <FaDirections color="#2196f3" />
                    </IconButton>
                  </Box>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
};

export default PopularDestinations;
