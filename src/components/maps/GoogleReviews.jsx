import React, { useState, useEffect } from 'react';
import { Box, Typography, Avatar, Rating, Divider, CircularProgress, Button, Chip, Paper } from '@mui/material';
import { googleMapsService } from '../../services/googleMapsService';

/**
 * GoogleReviews component for displaying reviews from Google Places API
 * @param {Object} props Component props
 * @param {string} props.placeId Google Place ID
 * @param {boolean} props.isLoading Whether data is still loading
 */
const GoogleReviews = ({ placeId, isLoading = false }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Fetch place details including reviews from Google Places API
  useEffect(() => {
    const fetchPlaceReviews = async () => {
      if (!placeId) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        
        // Get place details including reviews
        const details = await googleMapsService.getPlaceDetails(placeId);
        
        if (details && details.reviews) {
          setReviews(details.reviews);
        } else {
          setReviews([]);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching place reviews:', error);
        setError('Failed to fetch reviews. Please try again later.');
        setLoading(false);
      }
    };
    
    fetchPlaceReviews();
  }, [placeId]);
  
  // Format relative time
  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const reviewDate = new Date(timestamp * 1000); // Convert seconds to milliseconds
    const diffInSeconds = Math.floor((now - reviewDate) / 1000);
    
    const intervals = {
      year: 31536000,
      month: 2592000,
      week: 604800,
      day: 86400,
      hour: 3600,
      minute: 60
    };
    
    for (const [unit, seconds] of Object.entries(intervals)) {
      const interval = Math.floor(diffInSeconds / seconds);
      
      if (interval >= 1) {
        return interval === 1 ? `1 ${unit} ago` : `${interval} ${unit}s ago`;
      }
    }
    
    return 'Just now';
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
  
  // Render no reviews state
  if (!reviews || reviews.length === 0) {
    return (
      <Box className="w-full py-4 text-center">
        <Typography variant="body1">
          No Google reviews available for this place.
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box className="space-y-4">
      <Typography variant="h6" className="font-bold">
        Google Reviews
      </Typography>
      
      <div className="space-y-4">
        {reviews.map((review, index) => (
          <Paper key={index} className="p-4 rounded-lg shadow-sm">
            <div className="flex items-start space-x-3">
              <Avatar 
                src={review.profile_photo_url} 
                alt={review.author_name}
                className="w-10 h-10"
              />
              
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <Typography variant="subtitle1" className="font-medium">
                      {review.author_name}
                    </Typography>
                    <div className="flex items-center mt-1">
                      <Rating 
                        value={review.rating} 
                        readOnly 
                        size="small" 
                      />
                      <Typography variant="caption" className="ml-2 text-gray-500">
                        {formatRelativeTime(review.time)}
                      </Typography>
                    </div>
                  </div>
                  
                  <Chip 
                    label={`Google Review`}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                </div>
                
                <Typography variant="body2" className="mt-2">
                  {review.text}
                </Typography>
                
                {review.relative_time_description && (
                  <Typography variant="caption" className="block mt-2 text-gray-500">
                    {review.relative_time_description}
                  </Typography>
                )}
              </div>
            </div>
          </Paper>
        ))}
      </div>
      
      <Box className="flex justify-center mt-4">
        <Typography variant="body2" className="text-gray-500">
          Reviews sourced from Google Maps
        </Typography>
      </Box>
    </Box>
  );
};

export default GoogleReviews;
