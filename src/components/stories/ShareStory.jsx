import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Typography, 
  Paper, 
  Grid,
  Avatar,
  Chip,
  CircularProgress,
  Snackbar,
  Alert,
  styled,
  Tabs,
  Tab,
  IconButton,
  Autocomplete,
  Tooltip,
  Divider,
  LinearProgress
} from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import SendIcon from '@mui/icons-material/Send';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import TitleIcon from '@mui/icons-material/Title';
import DescriptionIcon from '@mui/icons-material/Description';
import cloudinaryService from '../../services/cloudinary';
import { useSelector, useDispatch } from 'react-redux';
import { toast } from 'react-toastify';

const StoryPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[3],
  transition: 'all 0.3s ease',
  '&:hover': {
    boxShadow: theme.shadows[6],
  },
  maxWidth: 800,
  margin: '0 auto'
}));

const MediaPreview = styled(Box)(({ theme }) => ({
  width: '100%',
  maxHeight: 350,
  borderRadius: theme.shape.borderRadius,
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
  boxShadow: theme.shadows[2],
  position: 'relative',
  overflow: 'hidden',
  backgroundColor: theme.palette.grey[100],
}));

const ImagePreview = styled('img')(({ theme }) => ({
  width: '100%',
  maxHeight: 350,
  objectFit: 'cover',
  borderRadius: theme.shape.borderRadius,
  display: 'block',
}));

const VideoPreview = styled('video')(({ theme }) => ({
  width: '100%',
  maxHeight: 350,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: '#000',
  display: 'block',
}));

const UploadButton = styled(Button)(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
  borderRadius: 20,
  padding: theme.spacing(1, 3),
  boxShadow: theme.shadows[2],
  '&:hover': {
    boxShadow: theme.shadows[4],
  },
}));

const ImagePlaceholder = styled(Box)(({ theme }) => ({
  width: '100%',
  height: 250,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: theme.palette.grey[100],
  borderRadius: theme.shape.borderRadius,
  border: `2px dashed ${theme.palette.primary.main}`,
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: theme.palette.grey[200],
    borderColor: theme.palette.primary.dark,
  }
}));

const StyledTabs = styled(Tabs)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  '& .MuiTabs-indicator': {
    height: 3,
    borderRadius: 3,
  },
}));

const StyledTab = styled(Tab)(({ theme }) => ({
  textTransform: 'none',
  fontWeight: 600,
  fontSize: '0.9rem',
  minHeight: 48,
  borderRadius: '8px 8px 0 0',
  '&.Mui-selected': {
    color: theme.palette.primary.main,
  },
}));

const UploadProgressWrapper = styled(Box)(({ theme }) => ({
  width: '100%',
  marginTop: theme.spacing(1),
  marginBottom: theme.spacing(1),
}));

/**
 * Share Your Story Component
 * Allows users to share their travel experiences with images or videos
 * @param {Function} onStorySubmit - Callback function when a story is submitted
 * @param {Object} initialStory - Initial story data for editing (optional)
 * @param {Boolean} isEditing - Whether we're editing an existing story
 */
const ShareStory = ({ onStorySubmit, initialStory = null, isEditing = false }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  
  // Form state
  const [title, setTitle] = useState(initialStory?.title || '');
  const [location, setLocation] = useState(initialStory?.location || '');
  const [description, setDescription] = useState(initialStory?.content || '');
  const [tags, setTags] = useState(initialStory?.tags || []);
  
  // Media state
  const [mediaPreview, setMediaPreview] = useState(initialStory?.mediaUrl || null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaType, setMediaType] = useState(initialStory?.mediaType || 'image'); // 'image' or 'video'
  const [existingMediaUrl, setExistingMediaUrl] = useState(initialStory?.mediaUrl || null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // UI state
  const [isUploading, setIsUploading] = useState(false);
  const [alert, setAlert] = useState({ open: false, message: '', severity: 'success' });
  const [uploadTab, setUploadTab] = useState(0); // 0 for image, 1 for video
  
  // Predefined tag options
  const tagOptions = [
    'adventure', 'beach', 'mountains', 'city', 'culture', 
    'food', 'hiking', 'history', 'nature', 'photography', 
    'relaxation', 'road trip', 'sightseeing', 'wildlife', 'family'
  ]
  
  // Reset form when user changes
  useEffect(() => {
    if (!user) {
      resetForm();
    }
  }, [user]);
  
  // Handle tab change between image and video upload
  const handleTabChange = (event, newValue) => {
    setUploadTab(newValue);
    setMediaType(newValue === 0 ? 'image' : 'video');
    // Clear existing media when switching tabs
    setMediaPreview(null);
    setMediaFile(null);
    setUploadProgress(0);
  };
  
  // Reset form to initial state
  const resetForm = () => {
    if (isEditing && initialStory) {
      setTitle(initialStory.title || '');
      setLocation(initialStory.location || '');
      setDescription(initialStory.content || '');
      setTags(initialStory.tags || []);
      setMediaPreview(initialStory.mediaUrl || null);
      setExistingMediaUrl(initialStory.mediaUrl || null);
      setMediaType(initialStory.mediaType || 'image');
    } else {
      setTitle('');
      setLocation('');
      setDescription('');
      setTags([]);
      setMediaPreview(null);
      setMediaFile(null);
      setExistingMediaUrl(null);
    }
    setUploadProgress(0);
    setUploadTab(0);
    setMediaType('image');
  };

  // Handle media file selection
  const handleMediaChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isVideo = file.type.includes('video');
      
      // Set media type based on file
      setMediaType(isVideo ? 'video' : 'image');
      
      // Check file size (max 10MB for images, 50MB for videos)
      const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxSize) {
        setAlert({
          open: true,
          message: `${isVideo ? 'Video' : 'Image'} size should be less than ${isVideo ? '50MB' : '10MB'}`,
          severity: 'error'
        });
        toast.error(`${isVideo ? 'Video' : 'Image'} size should be less than ${isVideo ? '50MB' : '10MB'}`);
        return;
      }
      
      setMediaFile(file);
      setUploadProgress(0);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setMediaPreview(event.target.result);
      };
      reader.readAsDataURL(file);
      
      // Update tab if needed
      if (isVideo && uploadTab === 0) {
        setUploadTab(1);
      } else if (!isVideo && uploadTab === 1) {
        setUploadTab(0);
      }
    }
  };
  
  // Handle tag changes
  const handleTagChange = (event, newValue) => {
    // Limit to 5 tags maximum
    if (newValue.length <= 5) {
      setTags(newValue);
    } else {
      toast.info('Maximum 5 tags allowed');
    }
  };
  
  // Clear selected media
  const clearMedia = () => {
    setMediaPreview(null);
    setMediaFile(null);
    setUploadProgress(0);
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate form
    if (!title.trim()) {
      toast.error('Please enter a title for your story');
      return;
    }
    
    if (!location.trim()) {
      toast.error('Please enter a location for your story');
      return;
    }
    
    if (!description.trim()) {
      toast.error('Please enter a description for your story');
      return;
    }
    
    if (!mediaFile) {
      toast.error(`Please upload ${mediaType === 'image' ? 'an image' : 'a video'} for your story`);
      return;
    }
    
    // If we're editing and not changing the media, skip validation
    if (isEditing && !mediaFile && existingMediaUrl) {
      // Continue with existing media
    } else {
      // Validate file before upload
      const { validateFileForUpload, MEDIA_TYPES, uploadMedia } = cloudinaryService;
      const validation = validateFileForUpload(mediaFile, mediaType === 'image' ? MEDIA_TYPES.IMAGE : MEDIA_TYPES.VIDEO);
      
      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }
    }
    
    // Upload media and submit story
    setIsUploading(true);
    setUploadProgress(0);
    
    const uploadToCloudinary = async () => {
      try {
        // Check if user is logged in
        if (!user) {
          toast.error('You must be logged in to share a story');
          return;
        }

        // Create folder path with user ID for better organization
        const uploadFolder = `explorehub/stories/${user?.uid || 'anonymous'}`;
        
        // If editing and not changing media, use existing media URL
        let mediaResult;
        if (isEditing && !mediaFile && existingMediaUrl) {
          // Use existing media
          mediaResult = {
            success: true,
            url: existingMediaUrl,
            publicId: initialStory.publicId || `existing-${Date.now()}`,
            format: initialStory.format,
            width: initialStory.width,
            height: initialStory.height,
            duration: initialStory.duration
          };
          // Show 100% progress
          setUploadProgress(100);
        } else {
          // Upload new media to Cloudinary with progress tracking
          const { uploadMedia, MEDIA_TYPES } = cloudinaryService;
          mediaResult = await uploadMedia(
            mediaFile, 
            uploadFolder, 
            mediaType === 'image' ? MEDIA_TYPES.IMAGE : MEDIA_TYPES.VIDEO,
            (progress) => {
              setUploadProgress(progress);
            }
          );
          
          if (!mediaResult.success) {
            throw new Error(mediaResult.error || 'Failed to upload media');
          }
        }
        
        // Create story object with tags and metadata
        const newStory = {
          id: isEditing ? initialStory.id : `story-${Date.now()}`,
          userId: user?.uid || 'anonymous',
          userName: user?.name || user?.displayName || 'Anonymous User',
          userAvatar: user?.photoURL || user?.avatar || 'https://via.placeholder.com/150',
          title: title.trim(),
          content: description.trim(),
          location: location.trim(),
          tags: tags,
          mediaType: mediaType,
          mediaUrl: mediaResult.url,
          publicId: mediaResult.publicId,
          format: mediaResult.format,
          width: mediaResult.width,
          height: mediaResult.height,
          duration: mediaResult.duration,
          images: mediaType === 'image' ? [mediaResult.url] : [],
          videos: mediaType === 'video' ? [mediaResult.url] : [],
          likes: isEditing ? initialStory.likes || 0 : 0,
          comments: isEditing ? initialStory.comments || 0 : 0,
          shares: isEditing ? initialStory.shares || 0 : 0,
          date: isEditing ? initialStory.date : new Date().toISOString().split('T')[0],
          createdAt: isEditing ? initialStory.createdAt : new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // Wait a moment to ensure the progress bar reaches 100%
        if (uploadProgress < 100) {
          setUploadProgress(100);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        // Call the onStorySubmit callback with the new story
        onStorySubmit(newStory);
        
        // Reset form if not editing
        if (!isEditing) {
          resetForm();
        }
        
        // Save to localStorage for demo purposes
        saveStoryToLocalStorage(newStory);
        
        toast.success(isEditing ? 'Your story has been updated successfully!' : 'Your story has been shared successfully!');
      } catch (error) {
        console.error('Error uploading story:', error);
        toast.error(error.message || 'Failed to share your story. Please try again.');
        setUploadProgress(0);
      } finally {
        setIsUploading(false);
      }
    };
    
    uploadToCloudinary();
      setLocation('');
      setDescription('');
      setMediaPreview(null);
      setMediaFile(null);
  };
  
  // Close alert message
  const handleCloseAlert = () => {
    setAlert({ ...alert, open: false });
  };
  
  // Check if form is valid
  const isFormValid = () => {
    return title.trim() && location.trim() && description.trim() && (mediaFile || (isEditing && existingMediaUrl));
  };
  
  // Save story to localStorage for demo purposes
  const saveStoryToLocalStorage = (story) => {
    try {
      // Get existing stories
      const existingStories = localStorage.getItem('userStories') 
        ? JSON.parse(localStorage.getItem('userStories')) 
        : [];
      
      // If editing, update the existing story
      if (isEditing) {
        const updatedStories = existingStories.map(s => 
          s.id === story.id ? story : s
        );
        localStorage.setItem('userStories', JSON.stringify(updatedStories));
      } else {
        // Add new story
        localStorage.setItem('userStories', JSON.stringify([story, ...existingStories]));
      }
    } catch (error) {
      console.error('Error saving story to localStorage:', error);
    }
  };

  return (
    <StoryPaper>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <TravelExploreIcon color="primary" sx={{ fontSize: 28, mr: 1 }} />
        <Typography variant="h5" component="h2" fontWeight="600">
          Share Your Travel Story
        </Typography>
      </Box>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Share your travel experiences with the ExploreHub community. Your stories help inspire others to discover new destinations and experiences.
      </Typography>
      
      {user ? (
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                placeholder="Give your story a catchy title"
                variant="outlined"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                InputProps={{
                  startAdornment: <TitleIcon color="primary" sx={{ mr: 1 }} />
                }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Location"
                placeholder="Where did this story take place?"
                variant="outlined"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                InputProps={{
                  startAdornment: <LocationOnIcon color="primary" sx={{ mr: 1 }} />
                }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <Autocomplete
                multiple
                id="story-tags"
                options={tagOptions}
                value={tags}
                onChange={handleTagChange}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip 
                      label={option} 
                      {...getTagProps({ index })} 
                      color="primary" 
                      variant="outlined"
                      size="small"
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    variant="outlined"
                    label="Tags"
                    placeholder="Add up to 5 tags"
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <LocalOfferIcon color="primary" sx={{ mr: 1 }} />
                          {params.InputProps.startAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                Add tags to help others find your story (e.g., adventure, beach, mountains)
              </Typography>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                placeholder="Share your experience in detail"
                variant="outlined"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                multiline
                rows={4}
                InputProps={{
                  startAdornment: <DescriptionIcon color="primary" sx={{ position: 'absolute', top: 15, left: 10 }} />,
                  sx: { paddingLeft: 4 }
                }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <StyledTabs 
                value={uploadTab} 
                onChange={handleTabChange} 
                aria-label="media upload tabs"
                variant="fullWidth"
              >
                <StyledTab icon={<ImageIcon />} label="Upload Image" />
                <StyledTab icon={<VideoLibraryIcon />} label="Upload Video" />
              </StyledTabs>
              
              <Divider sx={{ mb: 3 }} />
                <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                  <AddPhotoAlternateIcon sx={{ mr: 1 }} color="primary" />
                  Upload {mediaType === 'image' ? 'an Image' : 'a Video'}
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    (Required)
                  </Typography>
                </Typography>
                
                <input
                  accept={mediaType === 'image' ? 'image/*' : 'video/*'}
                  type="file"
                  id="story-media-upload"
                  style={{ display: 'none' }}
                  onChange={handleMediaChange}
                />
                
                {mediaPreview ? (
                  <MediaPreview>
                    {mediaType === 'image' ? (
                      <ImagePreview src={mediaPreview} alt="Story preview" />
                    ) : (
                      <VideoPreview src={mediaPreview} controls />
                    )}
                    <IconButton 
                      sx={{ 
                        position: 'absolute', 
                        top: 8, 
                        right: 8, 
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        color: 'white',
                        '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)' }
                      }}
                      onClick={clearMedia}
                    >
                      <CloseIcon />
                    </IconButton>
                    
                    {isUploading && (
                      <UploadProgressWrapper>
                        <LinearProgress variant="determinate" value={uploadProgress} />
                        <Typography variant="caption" color="text.secondary" align="center" sx={{ mt: 0.5, display: 'block' }}>
                          {uploadProgress < 100 ? 'Uploading...' : 'Processing...'} {uploadProgress}%
                        </Typography>
                      </UploadProgressWrapper>
                    )}
                    
                    {!isUploading && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
                        <Button 
                          variant="outlined" 
                          color="primary"
                          onClick={() => document.getElementById('story-media-upload').click()}
                          startIcon={mediaType === 'image' ? <ImageIcon /> : <VideoLibraryIcon />}
                        >
                          Change {mediaType === 'image' ? 'Image' : 'Video'}
                        </Button>
                      </Box>
                    )}
                  </MediaPreview>
                ) : (
                  <Tooltip title={`Click to upload a ${mediaType}`}>
                    <ImagePlaceholder onClick={() => document.getElementById('story-media-upload').click()}>
                      {mediaType === 'image' ? (
                        <ImageIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
                      ) : (
                        <VideoLibraryIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
                      )}
                      <Typography variant="body1" color="text.secondary" align="center">
                        Click to upload {mediaType === 'image' ? 'an image' : 'a video'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" align="center">
                        (Max size: {mediaType === 'image' ? '10MB' : '50MB'})
                      </Typography>
                    </ImagePlaceholder>
                  </Tooltip>
                )}
              </Grid>
              
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Avatar 
                    src={user?.photoURL} 
                    alt={user?.displayName || 'User'} 
                    sx={{ mr: 1 }}
                  >
                    {!user?.photoURL && <AccountCircleIcon />}
                  </Avatar>
                  <Box>
                    <Typography variant="body2" fontWeight="medium">
                      Posting as {user?.displayName || 'Anonymous User'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Your profile will be linked to this story
                    </Typography>
                  </Box>
                </Box>
                
                <Tooltip title={!isFormValid() ? 'Please fill all required fields' : 'Share your story with the community'}>
                  <span>
                    <UploadButton
                      type="submit"
                      variant="contained"
                      color="primary"
                      endIcon={isUploading ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                      disabled={isUploading || !isFormValid()}
                    >
                      {isUploading ? 'Uploading...' : 'Share Story'}
                    </UploadButton>
                  </span>
                </Tooltip>
              </Box>
            </Grid>
          </Grid>
        </Box>
      ) : (
        <Box sx={{ textAlign: 'center', py: 6, px: 2 }}>
          <AccountCircleIcon color="primary" sx={{ fontSize: 64, mb: 2, opacity: 0.7 }} />
          <Typography variant="h6" gutterBottom>
            Sign in to share your story
          </Typography>
          <Typography variant="body1" color="text.secondary" gutterBottom sx={{ mb: 3 }}>
            Join our community to share your travel experiences and inspire others
          </Typography>
          <Button 
            variant="contained" 
            color="primary"
            size="large"
            startIcon={<AccountCircleIcon />}
          >
            Sign In
          </Button>
        </Box>
      )}
      
      <Snackbar 
        open={alert.open} 
        autoHideDuration={6000} 
        onClose={handleCloseAlert}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseAlert} severity={alert.severity} sx={{ width: '100%' }}>
          {alert.message}
        </Alert>
      </Snackbar>
    </StoryPaper>
  );
};

export default ShareStory;
