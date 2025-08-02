import React, { useState, useEffect } from 'react';
import { Box, Typography, CircularProgress, Paper, Divider, Chip, Rating, Button, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import { FaMapMarkerAlt, FaPhone, FaGlobe, FaClock, FaMoneyBillWave, FaWheelchair, FaParking, FaWifi, FaUtensils, FaHotel } from 'react-icons/fa';
import { googleMapsService } from '../../services/googleMapsService';

/**
 * PlaceInfo component for displaying detailed information about a place from Google Places API
 * @param {Object} props Component props
 * @param {string} props.placeId Google Place ID
 * @param {Object} props.coordinates {lat, lng} object for the place
 * @param {boolean} props.isLoading Whether data is still loading
 */
const PlaceInfo = ({ placeId, coordinates, isLoading = false }) => {
  const [placeDetails, setPlaceDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Fetch place details from Google Places API
  useEffect(() => {
    const fetchPlaceDetails = async () => {
      if (!placeId && !coordinates) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        
        // If we have a place ID, use it to get details
        if (placeId) {
          const details = await googleMapsService.getPlaceDetails(placeId);
          setPlaceDetails(details);
        } else {
          // Otherwise, we need to find the place by coordinates
          // This would typically be handled by a reverse geocoding service
          setError('Place ID is required for detailed information');
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching place details:', error);
        setError('Failed to fetch place details. Please try again later.');
        setLoading(false);
      }
    };
    
    fetchPlaceDetails();
  }, [placeId, coordinates]);
  
  // Format opening hours
  const formatOpeningHours = (openingHours) => {
    if (!openingHours || !openingHours.weekday_text) {
      return 'Opening hours not available';
    }
    
    return openingHours.weekday_text;
  };
  
  // Format price level
  const formatPriceLevel = (priceLevel) => {
    if (priceLevel === undefined || priceLevel === null) {
      return 'Price information not available';
    }
    
    const levels = {
      0: 'Free',
      1: 'Inexpensive',
      2: 'Moderate',
      3: 'Expensive',
      4: 'Very Expensive'
    };
    
    return levels[priceLevel] || 'Price information not available';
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
  
  // Render no details state
  if (!placeDetails) {
    return (
      <Box className="w-full py-4">
        <Typography variant="body1">
          No additional information available from Google Places.
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box className="space-y-4">
      <Paper className="p-4 rounded-lg shadow-sm">
        <Typography variant="h6" className="font-bold mb-2">
          Contact Information
        </Typography>
        <Divider className="mb-3" />
        
        <List dense>
          {placeDetails.formatted_address && (
            <ListItem>
              <ListItemIcon>
                <FaMapMarkerAlt className="text-primary-600" />
              </ListItemIcon>
              <ListItemText 
                primary="Address" 
                secondary={placeDetails.formatted_address} 
              />
            </ListItem>
          )}
          
          {placeDetails.formatted_phone_number && (
            <ListItem>
              <ListItemIcon>
                <FaPhone className="text-primary-600" />
              </ListItemIcon>
              <ListItemText 
                primary="Phone" 
                secondary={placeDetails.formatted_phone_number} 
              />
            </ListItem>
          )}
          
          {placeDetails.website && (
            <ListItem>
              <ListItemIcon>
                <FaGlobe className="text-primary-600" />
              </ListItemIcon>
              <ListItemText 
                primary="Website" 
                secondary={
                  <a 
                    href={placeDetails.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {placeDetails.website}
                  </a>
                } 
              />
            </ListItem>
          )}
        </List>
      </Paper>
      
      {placeDetails.opening_hours && (
        <Paper className="p-4 rounded-lg shadow-sm">
          <Typography variant="h6" className="font-bold mb-2">
            Opening Hours
          </Typography>
          <Divider className="mb-3" />
          
          <List dense>
            {formatOpeningHours(placeDetails.opening_hours).map((day, index) => (
              <ListItem key={index}>
                <ListItemIcon>
                  <FaClock className="text-primary-600" />
                </ListItemIcon>
                <ListItemText primary={day} />
              </ListItem>
            ))}
          </List>
          
          {placeDetails.opening_hours.open_now !== undefined && (
            <Chip 
              label={placeDetails.opening_hours.open_now ? 'Open Now' : 'Closed Now'} 
              color={placeDetails.opening_hours.open_now ? 'success' : 'error'}
              className="mt-2"
            />
          )}
        </Paper>
      )}
      
      <Paper className="p-4 rounded-lg shadow-sm">
        <Typography variant="h6" className="font-bold mb-2">
          Additional Information
        </Typography>
        <Divider className="mb-3" />
        
        <div className="grid grid-cols-2 gap-4">
          {placeDetails.price_level !== undefined && (
            <div>
              <Typography variant="subtitle2" className="font-medium">
                Price Level
              </Typography>
              <div className="flex items-center mt-1">
                <FaMoneyBillWave className="text-green-600 mr-2" />
                <Typography variant="body2">
                  {formatPriceLevel(placeDetails.price_level)}
                </Typography>
              </div>
            </div>
          )}
          
          {placeDetails.rating !== undefined && (
            <div>
              <Typography variant="subtitle2" className="font-medium">
                Rating
              </Typography>
              <div className="flex items-center mt-1">
                <Rating 
                  value={placeDetails.rating} 
                  precision={0.1} 
                  readOnly 
                  size="small" 
                />
                <Typography variant="body2" className="ml-2">
                  {placeDetails.rating} 
                  {placeDetails.user_ratings_total && (
                    <span className="text-gray-500 text-sm ml-1">
                      ({placeDetails.user_ratings_total})
                    </span>
                  )}
                </Typography>
              </div>
            </div>
          )}
        </div>
        
        {placeDetails.types && placeDetails.types.length > 0 && (
          <div className="mt-4">
            <Typography variant="subtitle2" className="font-medium mb-2">
              Categories
            </Typography>
            <div className="flex flex-wrap gap-2">
              {placeDetails.types.map((type, index) => (
                <Chip 
                  key={index} 
                  label={type.replace(/_/g, ' ')} 
                  size="small" 
                  className="capitalize"
                />
              ))}
            </div>
          </div>
        )}
      </Paper>
      
      {/* Amenities - These would typically come from the place details */}
      <Paper className="p-4 rounded-lg shadow-sm">
        <Typography variant="h6" className="font-bold mb-2">
          Amenities
        </Typography>
        <Divider className="mb-3" />
        
        <div className="grid grid-cols-2 gap-y-3">
          {/* These are example amenities - in a real app, you would check if these exist in the place details */}
          <div className="flex items-center">
            <FaWifi className="text-primary-600 mr-2" />
            <Typography variant="body2">Free WiFi</Typography>
          </div>
          <div className="flex items-center">
            <FaParking className="text-primary-600 mr-2" />
            <Typography variant="body2">Parking Available</Typography>
          </div>
          <div className="flex items-center">
            <FaWheelchair className="text-primary-600 mr-2" />
            <Typography variant="body2">Wheelchair Accessible</Typography>
          </div>
          <div className="flex items-center">
            <FaUtensils className="text-primary-600 mr-2" />
            <Typography variant="body2">Restaurant</Typography>
          </div>
        </div>
      </Paper>
      
      {/* View on Google Maps button */}
      <Box className="flex justify-center mt-4">
        <Button 
          variant="contained" 
          color="primary"
          href={`https://www.google.com/maps/place/?q=place_id:${placeId}`}
          target="_blank"
          rel="noopener noreferrer"
          fullWidth
        >
          View on Google Maps
        </Button>
      </Box>
    </Box>
  );
};

export default PlaceInfo;
