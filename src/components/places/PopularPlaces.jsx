import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Card, 
  CardMedia, 
  CardContent, 
  CardActionArea, 
  Chip, 
  Rating, 
  Skeleton,
  CircularProgress,
  Button,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  LocationOn as LocationIcon, 
  Star as StarIcon,
  FavoriteBorder as FavoriteIcon,
  Favorite as FavoriteFilledIcon,
  DirectionsCar as DirectionsIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { googleMapsService } from '../../services/googleMapsService';
import PlaceDetail from './PlaceDetail';

/**
 * PopularPlaces component for displaying popular places from Google Places API
 * @param {Object} props Component props
 * @param {string} props.title Section title
 * @param {string} props.type Type of places to display (e.g., 'tourist_attraction', 'restaurant')
 * @param {Object} props.location Optional location to search near
 * @param {number} props.count Number of places to display
 */
const PopularPlaces = ({
  title = 'Popular Places',
  type = 'tourist_attraction',
  location = null,
  count = 6
}) => {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [photoUrls, setPhotoUrls] = useState({});

  // Default locations for popular destinations if no location is provided
  const defaultLocations = [
    { name: 'Taj Mahal, India', coordinates: { lat: 27.1751, lng: 78.0421 } },
    { name: 'Eiffel Tower, Paris', coordinates: { lat: 48.8584, lng: 2.2945 } },
    { name: 'Great Wall of China', coordinates: { lat: 40.4319, lng: 116.5704 } },
    { name: 'Machu Picchu, Peru', coordinates: { lat: -13.1631, lng: -72.5450 } },
    { name: 'Colosseum, Rome', coordinates: { lat: 41.8902, lng: 12.4922 } },
    { name: 'Petra, Jordan', coordinates: { lat: 30.3285, lng: 35.4444 } },
    { name: 'Christ the Redeemer, Rio', coordinates: { lat: -22.9519, lng: -43.2106 } },
    { name: 'Chichen Itza, Mexico', coordinates: { lat: 20.6843, lng: -88.5677 } },
    { name: 'Great Pyramid of Giza', coordinates: { lat: 29.9792, lng: 31.1342 } },
    { name: 'Angkor Wat, Cambodia', coordinates: { lat: 13.4125, lng: 103.8670 } },
    { name: 'Statue of Liberty, New York', coordinates: { lat: 40.6892, lng: -74.0445 } },
    { name: 'Sydney Opera House', coordinates: { lat: -33.8568, lng: 151.2153 } }
  ];

  // Predefined famous places with images to ensure we have good data
  const famousPlaces = [
    {
      place_id: 'ChIJASFVO5fvDDkRaVVuKH8ZPOQ',
      name: 'Taj Mahal',
      vicinity: 'Agra, Uttar Pradesh, India',
      rating: 4.8,
      user_ratings_total: 215000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 27.1751, lng: () => 78.0421 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Taj_Mahal_in_India_-_Kristian_Bertel.jpg/1200px-Taj_Mahal_in_India_-_Kristian_Bertel.jpg'
      }]
    },
    {
      place_id: 'ChIJLU7jZClu5kcR4PcOOO6p3I0',
      name: 'Eiffel Tower',
      vicinity: 'Paris, France',
      rating: 4.7,
      user_ratings_total: 230000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 48.8584, lng: () => 2.2945 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Tour_Eiffel_Wikimedia_Commons_%28cropped%29.jpg/800px-Tour_Eiffel_Wikimedia_Commons_%28cropped%29.jpg'
      }]
    },
    {
      place_id: 'ChIJP1j6vt8u5RQRvQ6HIMKkNV0',
      name: 'Colosseum',
      vicinity: 'Rome, Italy',
      rating: 4.7,
      user_ratings_total: 210000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 41.8902, lng: () => 12.4922 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Colosseo_2020.jpg/1200px-Colosseo_2020.jpg'
      }]
    },
    {
      place_id: 'ChIJyUfHRNuzpZERbWvQKoIwXto',
      name: 'Machu Picchu',
      vicinity: 'Cusco Region, Peru',
      rating: 4.9,
      user_ratings_total: 150000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => -13.1631, lng: () => -72.5450 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Machu_Picchu%2C_Peru.jpg/1200px-Machu_Picchu%2C_Peru.jpg'
      }]
    },
    {
      place_id: 'ChIJWVMZRMLYpBIRGJJ9eqpkPQI',
      name: 'Petra',
      vicinity: 'Ma\'an Governorate, Jordan',
      rating: 4.8,
      user_ratings_total: 120000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 30.3285, lng: () => 35.4444 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/The_Treasury_Petra_Jordan_BW_21.jpg/800px-The_Treasury_Petra_Jordan_BW_21.jpg'
      }]
    },
    {
      place_id: 'ChIJtzEjcXXZmwcRRzd0Oe2yCU0',
      name: 'Christ the Redeemer',
      vicinity: 'Rio de Janeiro, Brazil',
      rating: 4.7,
      user_ratings_total: 140000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => -22.9519, lng: () => -43.2106 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Aerial_view_of_the_Statue_of_Christ_the_Redeemer.jpg/800px-Aerial_view_of_the_Statue_of_Christ_the_Redeemer.jpg'
      }]
    },
    {
      place_id: 'ChIJdRnTGxDZ_IURXJRMI1JqWlI',
      name: 'Chichen Itza',
      vicinity: 'Yucatan, Mexico',
      rating: 4.8,
      user_ratings_total: 110000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 20.6843, lng: () => -88.5677 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Chichen_Itza_3.jpg/1200px-Chichen_Itza_3.jpg'
      }]
    },
    {
      place_id: 'ChIJNWGehJO_j4AR71VdfkO-DXA',
      name: 'Great Pyramid of Giza',
      vicinity: 'Giza, Egypt',
      rating: 4.8,
      user_ratings_total: 160000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 29.9792, lng: () => 31.1342 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Kheops-Pyramid.jpg/1200px-Kheops-Pyramid.jpg'
      }]
    },
    {
      place_id: 'ChIJvUz2ZzXBDTERt8eky0uKRSA',
      name: 'Angkor Wat',
      vicinity: 'Siem Reap, Cambodia',
      rating: 4.8,
      user_ratings_total: 130000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 13.4125, lng: () => 103.8670 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Ankor_Wat_temple.jpg/1200px-Ankor_Wat_temple.jpg'
      }]
    },
    {
      place_id: 'ChIJPTacEpBQwokRKwIlDXelxkA',
      name: 'Statue of Liberty',
      vicinity: 'New York, USA',
      rating: 4.7,
      user_ratings_total: 190000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => 40.6892, lng: () => -74.0445 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Lady_Liberty_under_a_blue_sky_%28cropped%29.jpg/800px-Lady_Liberty_under_a_blue_sky_%28cropped%29.jpg'
      }]
    },
    {
      place_id: 'ChIJ3S-JXmauEmsRUcIaWtf4MzE',
      name: 'Sydney Opera House',
      vicinity: 'Sydney, Australia',
      rating: 4.7,
      user_ratings_total: 170000,
      types: ['tourist_attraction', 'point_of_interest'],
      geometry: {
        location: { lat: () => -33.8568, lng: () => 151.2153 }
      },
      photos: [{ 
        getUrl: () => 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Sydney_Opera_House_-_Dec_2008.jpg/1200px-Sydney_Opera_House_-_Dec_2008.jpg'
      }]
    }
  ];

  // Load favorites from localStorage
  useEffect(() => {
    const savedFavorites = localStorage.getItem('favoritePlaces');
    if (savedFavorites) {
      try {
        setFavorites(JSON.parse(savedFavorites));
      } catch (error) {
        console.error('Error parsing favorites:', error);
      }
    }
  }, []);

  // Fetch popular places
  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        console.log('Starting to fetch places...');
        setLoading(true);
        setError(null);
        
        // Use predefined famous places to ensure we have good data
        setPlaces(famousPlaces);
        
        // Create photo URLs object using Google Maps API format
        const photoUrlsObj = {};
        famousPlaces.forEach(place => {
          if (place.photos && place.photos.length > 0) {
            // Store the getUrl function instead of the URL string
            photoUrlsObj[place.place_id] = place.photos[0].getUrl;
          }
        });
        
        setPhotoUrls(photoUrlsObj);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching places:', error);
        setError('Failed to load places. Please try again later.');
        setLoading(false);
      }
    };
    
    fetchPlaces();
  }, []);

  // Toggle favorite status
  const toggleFavorite = (e, place) => {
    e.stopPropagation();
    
    const isFavorite = favorites.some(fav => fav.place_id === place.place_id);
    let newFavorites;
    
    if (isFavorite) {
      newFavorites = favorites.filter(fav => fav.place_id !== place.place_id);
    } else {
      const newFavorite = {
        place_id: place.place_id,
        name: place.name,
        vicinity: place.vicinity,
        rating: place.rating,
        user_ratings_total: place.user_ratings_total,
        types: place.types
      };
      
      newFavorites = [...favorites, newFavorite];
    }
    
    setFavorites(newFavorites);
    localStorage.setItem('favoritePlaces', JSON.stringify(newFavorites));
  };

  // Handle place selection
  const handlePlaceSelect = (place) => {
    console.log('Selected place:', place);
    
    // Open the details dialog directly instead of navigating to a new page
    setSelectedPlace(place);
  };

  // Get directions to a place
  const getDirections = (e, place) => {
    e.stopPropagation();
    
    if (place.geometry && place.geometry.location) {
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      
      // Instead of opening Google Maps, we'll open the place detail with navigation tab active
      setSelectedPlace(place);
      // We'll pass an additional parameter to indicate we want to show navigation
      localStorage.setItem('showNavigation', 'true');
    }
  };

  // Close place detail dialog
  const handleCloseDetail = () => {
    setSelectedPlace(null);
    localStorage.removeItem('showNavigation');
  };

  // Render loading skeleton
  const renderSkeleton = () => (
    <Grid container spacing={3}>
      {Array.from(new Array(count)).map((_, index) => (
        <Grid item xs={12} sm={6} md={4} key={index}>
          <Card sx={{ 
            height: '100%', 
            display: 'flex', 
            flexDirection: 'column', 
            borderRadius: 2,
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
          }}>
            <Skeleton variant="rectangular" height={250} />
            <CardContent>
              <Skeleton variant="text" height={28} width="80%" />
              <Skeleton variant="text" height={20} width="60%" />
              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center' }}>
                <Skeleton variant="text" height={24} width={120} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  // Render error message
  const renderError = () => (
    <Box sx={{ textAlign: 'center', py: 4 }}>
      <Typography color="error" gutterBottom>
        {error}
      </Typography>
      <Button 
        variant="outlined" 
        color="primary" 
        onClick={() => window.location.reload()}
        sx={{ mt: 2 }}
      >
        Try Again
      </Button>
    </Box>
  );

  // Render place cards
  const renderPlaceCards = () => (
    <Grid container spacing={3}>
      {/* {places.map((place) => {
        const isFavorite = favorites.some(fav => fav.place_id === place.place_id);
        
        return (
          <Grid item xs={12} sm={6} md={4} key={place.place_id}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                borderRadius: 2,
                overflow: 'hidden',
                transition: 'transform 0.2s, box-shadow 0.2s',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
                }
              }}
            >
              <CardActionArea 
                onClick={() => handlePlaceSelect(place)}
                sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <Box sx={{ position: 'relative', height: 220, width: '100%' }}>
                  <CardMedia
                    component="img"
                    sx={{ 
                      height: '100%',
                      width: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center'
                    }}
                    image={typeof photoUrls[place.place_id] === 'function' 
                      ? photoUrls[place.place_id]() 
                      : '/images/no-image.jpg'}
                    alt={place.name}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/no-image.jpg';
                    }}
                  />
                </Box>
                <CardContent sx={{ flexGrow: 1, p: 2 }}>
                  <Typography variant="h6" component="h3" gutterBottom sx={{ 
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    lineHeight: '1.2',
                    height: '2.4em',
                    fontWeight: 'bold'
                  }}>
                    {place.name}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <LocationIcon fontSize="small" color="primary" sx={{ mr: 0.5, flexShrink: 0 }} />
                    <Typography variant="body2" color="text.secondary" sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: '1.2',
                      height: '2.4em'
                    }}>
                      {place.vicinity}
                    </Typography>
                  </Box>
                  
                  {place.rating && (
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Rating 
                        value={place.rating} 
                        precision={0.5} 
                        readOnly 
                        size="small"
                        sx={{ mr: 1 }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        {place.rating.toFixed(1)} ({place.user_ratings_total})
                      </Typography>
                    </Box>
                  )}
                  
                  {place.types && place.types.length > 0 && (
                    <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {place.types.slice(0, 3).map((type, index) => (
                        <Chip 
                          key={index} 
                          label={type.replace(/_/g, ' ')} 
                          size="small"
                          sx={{ 
                            textTransform: 'capitalize',
                            fontSize: '0.7rem'
                          }}
                        />
                      ))}
                    </Box>
                  )}
                </CardContent>
              </CardActionArea>
              
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between',
                  p: 1,
                  borderTop: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <Tooltip title="View Details">
                  <IconButton 
                    size="small" 
                    color="primary"
                    onClick={() => handlePlaceSelect(place)}
                  >
                    <InfoIcon />
                  </IconButton>
                </Tooltip>
                
                <Tooltip title="Navigate">
                  <IconButton 
                    size="small" 
                    color="primary"
                    onClick={(e) => getDirections(e, place)}
                  >
                    <DirectionsIcon />
                  </IconButton>
                </Tooltip>
                
                <Tooltip title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}>
                  <IconButton 
                    size="small" 
                    color={isFavorite ? "error" : "default"}
                    onClick={(e) => toggleFavorite(e, place)}
                  >
                    {isFavorite ? <FavoriteFilledIcon /> : <FavoriteIcon />}
                  </IconButton>
                </Tooltip>
              </Box>
            </Card>
          </Grid>
        );
      })} */}
    </Grid>
  );

  return (
    <Box sx={{ mb: 6 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 'bold' }}>
          {title}
        </Typography>
        
        {loading && (
          <CircularProgress size={24} sx={{ ml: 2 }} />
        )}
      </Box>
      
      {loading ? renderSkeleton() : error ? renderError() : renderPlaceCards()}
      
      {selectedPlace && (
        <PlaceDetail
          open={Boolean(selectedPlace)}
          onClose={handleCloseDetail}
          place={selectedPlace}
          showNavigation={localStorage.getItem('showNavigation') === 'true'}
        />
      )}
    </Box>
  );
};

export default PopularPlaces;
