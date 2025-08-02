import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Button, TextField, Rating, Typography } from '@mui/material';
import { addReview, fetchReviews } from '../../redux/slices/reviewsSlice';

const ReviewForm = ({ placeId }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return <Typography variant="body2" color="text.secondary">Sign in to write a review.</Typography>;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating || !comment.trim()) return;
    setSubmitting(true);
    await dispatch(addReview({
      placeId,
      reviewData: {
        rating,
        comment,
        userId: user.uid,
        userName: user.displayName || 'Anonymous',
        userImageUrl: user.imageUrl || '',
        createdAt: new Date().toISOString(),
      }
    }));
    setRating(0);
    setComment('');
    setSubmitting(false);
    dispatch(fetchReviews(placeId));
  };

  return (
    <Box component="form" onSubmit={handleSubmit} mt={2} mb={2}>
      <Typography variant="h6">Write a Review</Typography>
      <Rating
        value={rating}
        onChange={(_, value) => setRating(value)}
        size="large"
        sx={{ mb: 1 }}
      />
      <TextField
        label="Your review"
        value={comment}
        onChange={e => setComment(e.target.value)}
        multiline
        rows={3}
        fullWidth
        required
        sx={{ mb: 1 }}
      />
      <Button type="submit" variant="contained" color="primary" disabled={submitting || !rating || !comment.trim()}>
        Submit
      </Button>
    </Box>
  );
};

export default ReviewForm;
