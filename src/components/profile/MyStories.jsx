import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  CardMedia, 
  CardActions,
  Button,
  Grid,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Tooltip,
  Menu,
  MenuItem
} from '@mui/material';
import { useSelector } from 'react-redux';
import { 
  Edit as EditIcon, 
  Delete as DeleteIcon, 
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import ShareStory from '../stories/ShareStory';

/**
 * My Stories component for the profile section
 * Allows users to view, edit, and delete their stories
 */
const MyStories = () => {
  const { user } = useSelector(state => state.auth);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStory, setSelectedStory] = useState(null);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [activeStoryId, setActiveStoryId] = useState(null);

  // Fetch user stories on component mount
  useEffect(() => {
    fetchUserStories();
  }, [user]);

  // Fetch user stories from localStorage or API
  const fetchUserStories = () => {
    setLoading(true);
    
    try {
      // In a real app, you would fetch from an API
      // For now, we'll get stories from localStorage
      const allStories = localStorage.getItem('userStories') 
        ? JSON.parse(localStorage.getItem('userStories')) 
        : [];
      
      // Filter stories by current user
      const userStories = user?.uid 
        ? allStories.filter(story => story.userId === user.uid)
        : [];
      
      setStories(userStories);
    } catch (error) {
      console.error('Error fetching user stories:', error);
      toast.error('Failed to load your stories');
    } finally {
      setLoading(false);
    }
  };

  // Handle menu open
  const handleMenuOpen = (event, storyId) => {
    setMenuAnchorEl(event.currentTarget);
    setActiveStoryId(storyId);
  };

  // Handle menu close
  const handleMenuClose = () => {
    setMenuAnchorEl(null);
    setActiveStoryId(null);
  };

  // Handle edit story
  const handleEdit = (story) => {
    setSelectedStory(story);
    setOpenEditDialog(true);
    handleMenuClose();
  };

  // Handle delete story
  const handleDeleteClick = (story) => {
    setSelectedStory(story);
    setOpenDeleteDialog(true);
    handleMenuClose();
  };

  // Confirm delete story
  const confirmDelete = () => {
    if (!selectedStory) return;
    
    try {
      // In a real app, you would call an API
      // For now, we'll update localStorage
      const allStories = localStorage.getItem('userStories') 
        ? JSON.parse(localStorage.getItem('userStories')) 
        : [];
      
      const updatedStories = allStories.filter(story => story.id !== selectedStory.id);
      localStorage.setItem('userStories', JSON.stringify(updatedStories));
      
      // Update local state
      setStories(prev => prev.filter(story => story.id !== selectedStory.id));
      
      toast.success('Story deleted successfully');
    } catch (error) {
      console.error('Error deleting story:', error);
      toast.error('Failed to delete story');
    } finally {
      setOpenDeleteDialog(false);
      setSelectedStory(null);
    }
  };

  // Handle story update
  const handleStoryUpdate = (updatedStory) => {
    try {
      // In a real app, you would call an API
      // For now, we'll update localStorage
      const allStories = localStorage.getItem('userStories') 
        ? JSON.parse(localStorage.getItem('userStories')) 
        : [];
      
      const updatedStories = allStories.map(story => 
        story.id === updatedStory.id ? updatedStory : story
      );
      
      localStorage.setItem('userStories', JSON.stringify(updatedStories));
      
      // Update local state
      setStories(prev => prev.map(story => 
        story.id === updatedStory.id ? updatedStory : story
      ));
      
      setOpenEditDialog(false);
      setSelectedStory(null);
      toast.success('Story updated successfully');
    } catch (error) {
      console.error('Error updating story:', error);
      toast.error('Failed to update story');
    }
  };

  // If not logged in
  if (!user) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" gutterBottom>
          Please sign in to view your stories
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2" fontWeight="bold">
          My Stories
        </Typography>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : stories.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 4, backgroundColor: 'rgba(0,0,0,0.02)' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              You haven't shared any stories yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Start sharing your travel experiences with the community
            </Typography>
            <Button 
              variant="contained" 
              color="primary"
              onClick={() => window.location.href = '/insights'}
            >
              Share Your First Story
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {stories.map(story => (
            <Grid item xs={12} sm={6} md={4} key={story.id}>
              <Card sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: 6
                }
              }}>
                <CardMedia
                  component={story.mediaType === 'video' ? 'video' : 'img'}
                  image={story.mediaUrl}
                  alt={story.title}
                  controls={story.mediaType === 'video'}
                  sx={{ 
                    height: 200,
                    objectFit: 'cover'
                  }}
                />
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h6" component="h3" gutterBottom noWrap>
                      {story.title}
                    </Typography>
                    <IconButton 
                      size="small" 
                      onClick={(e) => handleMenuOpen(e, story.id)}
                      aria-label="story options"
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <LocationIcon fontSize="small" color="action" sx={{ mr: 0.5 }} />
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {story.location}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CalendarIcon fontSize="small" color="action" sx={{ mr: 0.5 }} />
                    <Typography variant="body2" color="text.secondary">
                      {story.date}
                    </Typography>
                  </Box>
                  
                  <Typography 
                    variant="body2" 
                    color="text.secondary"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      mb: 2
                    }}
                  >
                    {story.content}
                  </Typography>
                  
                  {story.tags && story.tags.length > 0 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 'auto' }}>
                      {story.tags.slice(0, 3).map(tag => (
                        <Chip 
                          key={tag} 
                          label={tag} 
                          size="small" 
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                      {story.tags.length > 3 && (
                        <Chip 
                          label={`+${story.tags.length - 3}`} 
                          size="small" 
                          variant="outlined"
                          sx={{ fontSize: '0.7rem' }}
                        />
                      )}
                    </Box>
                  )}
                </CardContent>
                <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Tooltip title="Edit story">
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => handleEdit(story)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete story">
                      <IconButton 
                        size="small" 
                        color="error"
                        onClick={() => handleDeleteClick(story)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  <Button 
                    size="small" 
                    endIcon={<VisibilityIcon />}
                    onClick={() => window.location.href = `/insights/${story.id}`}
                  >
                    View
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Story options menu */}
      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleEdit(stories.find(s => s.id === activeStoryId))}>
          <EditIcon fontSize="small" sx={{ mr: 1 }} />
          Edit Story
        </MenuItem>
        <MenuItem 
          onClick={() => handleDeleteClick(stories.find(s => s.id === activeStoryId))}
          sx={{ color: 'error.main' }}
        >
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
          Delete Story
        </MenuItem>
      </Menu>

      {/* Edit story dialog */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit Story</DialogTitle>
        <DialogContent>
          {selectedStory && (
            <ShareStory 
              onStorySubmit={handleStoryUpdate}
              initialStory={selectedStory}
              isEditing={true}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
      >
        <DialogTitle>Delete Story</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this story? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MyStories;
