import React from 'react';
import { useSelector } from 'react-redux';
import { Box, Typography, Rating, Divider, Avatar } from '@mui/material';

const ReviewList = ({ placeId }) => {
  const { reviews, isLoading, error } = useSelector(state => state.reviews);
  const filteredReviews = reviews.filter(r => r.placeId === placeId);

  if (isLoading) return <Typography>Loading reviews...</Typography>;
  if (error) return <Typography color="error">{error}</Typography>;
  if (!filteredReviews.length) return <Typography>No reviews yet.</Typography>;

  return (
    <Box mt={2}>
      {filteredReviews.map((review, idx) => (
        <Box key={review.id || idx} mb={2}>
          <Box display="flex" alignItems="center" mb={1}>
            <Avatar src={review.userImageUrl || ''} alt={review.userName || 'User'} sx={{ width: 32, height: 32, mr: 1 }} />
            <Typography fontWeight="bold">{review.userName || 'Anonymous'}</Typography>
            <Rating value={review.rating} readOnly size="small" sx={{ ml: 2 }} />
            <Typography variant="caption" sx={{ ml: 2, color: 'gray' }}>
              {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
            </Typography>
          </Box>
          <Typography>{review.comment}</Typography>
          {idx < filteredReviews.length - 1 && <Divider sx={{ mt: 1, mb: 1 }} />}
        </Box>
      ))}
    </Box>
  );
};

export default ReviewList;
