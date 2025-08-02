import React, { useState } from 'react';
import { 
  Card, 
  CardMedia, 
  CardContent, 
  Typography, 
  Box, 
  Rating, 
  Button, 
  IconButton 
} from '@mui/material';
import { 
  FaMapMarkerAlt, 
  FaHeart, 
  FaRegHeart 
} from 'react-icons/fa';
import PlaceDetail from '../../components/places/PlaceDetail'; // Make sure this path is correct

const SearchResultCard = ({ place, onFavoriteToggle, favorites = [] }) => {
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [isFavorite, setIsFavorite] = useState(
    favorites.some(fav => fav.id === place.id)
  );

  const getPhotoUrl = () => {
    if (place.photos && place.photos.length > 0) {
      return `https://maps.googleapis.com/maps/api/staticmap?center=${place.location.lat},${place.location.lng}&zoom=16&size=500x300&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`;
    }
    return "https://via.placeholder.com/500x300?text=No+Image";
  };

  const handlePlaceSelect = (place) => {
    setSelectedPlace(place);
  };

  const handleCloseDetail = () => {
    setSelectedPlace(null);
  };

  const handleFavoriteToggle = (e) => {
    e.stopPropagation();
    setIsFavorite(!isFavorite);
    onFavoriteToggle(place);
  };

  return (
    <>
      <Card 
        sx={{ 
          maxWidth: 500, 
          m: 2, 
          borderRadius: 4, 
          boxShadow: 3,
          cursor: 'pointer',
          '&:hover': {
            transform: 'scale(1.02)',
            transition: 'transform 0.3s ease'
          }
        }} 
        onClick={() => handlePlaceSelect(place)}
      >
        <CardMedia
          component="img"
          height="200"
          image={getPhotoUrl()}
          alt={place.name}
        />
        <CardContent>
          <Typography variant="h6">{place.name}</Typography>
          <Typography variant="body2" color="text.secondary" mb={1}>
            {place.address}
          </Typography>

          <Box display="flex" alignItems="center" gap={1} mb={1}>
            <Rating 
              value={place.rating || 0} 
              precision={0.1} 
              readOnly 
              size="small" 
            />
            <Typography variant="body2">({place.user_ratings_total || 0})</Typography>
          </Box>

          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Button 
              variant="outlined"
              startIcon={<FaMapMarkerAlt />}
              onClick={(e) => {
                e.stopPropagation();
                window.open(
                  `https://www.google.com/maps/search/?api=1&query=${place.location.lat},${place.location.lng}`, 
                  '_blank'
                );
              }}
            >
              View on Map
            </Button>

            <IconButton onClick={handleFavoriteToggle}>
              {isFavorite ? <FaHeart color="red" /> : <FaRegHeart />}
            </IconButton>
          </Box>
        </CardContent>
      </Card>
      
      {selectedPlace && (
        <PlaceDetail
          open={Boolean(selectedPlace)}
          onClose={handleCloseDetail}
          place={selectedPlace}
          placeId={selectedPlace.place_id || selectedPlace.id}
        />
      )}
    </>
  );
};

export default SearchResultCard;