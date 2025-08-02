import React, { useState, useRef } from 'react';
import { 
  Box, 
  Button, 
  CircularProgress, 
  Typography, 
  IconButton,
  Paper,
  styled
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import { uploadImage } from '../../services/cloudinary';

const UploadContainer = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  borderRadius: theme.shape.borderRadius,
  border: `2px dashed ${theme.palette.primary.main}`,
  backgroundColor: theme.palette.background.paper,
  transition: 'all 0.3s ease',
  '&:hover': {
    borderColor: theme.palette.primary.dark,
  }
}));

const DropZone = styled(Box)(({ theme, isDragActive }) => ({
  width: '100%',
  minHeight: 150,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: theme.spacing(2),
  backgroundColor: isDragActive 
    ? theme.palette.action.hover 
    : 'transparent',
  borderRadius: theme.shape.borderRadius,
  transition: 'all 0.3s ease',
}));

const PreviewContainer = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
  position: 'relative',
  width: '100%',
  display: 'flex',
  justifyContent: 'center',
}));

const PreviewImage = styled('img')(({ theme }) => ({
  maxWidth: '100%',
  maxHeight: 200,
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
}));

const DeleteButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: -10,
  right: -10,
  backgroundColor: theme.palette.error.main,
  color: theme.palette.error.contrastText,
  '&:hover': {
    backgroundColor: theme.palette.error.dark,
  },
}));

/**
 * Image Uploader Component with Cloudinary integration
 * 
 * @param {Object} props
 * @param {Function} props.onImageUpload - Callback function when image is uploaded
 * @param {string} props.folder - Cloudinary folder to upload to
 * @param {string} props.initialImage - Initial image URL (if any)
 */
const ImageUploader = ({ onImageUpload, folder = 'explorehub', initialImage = null }) => {
  const [image, setImage] = useState(initialImage);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (file) => {
    // Check if file is an image
    if (!file.type.match('image.*')) {
      setError('Please select an image file (jpg, png, gif, etc.)');
      return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB');
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      const result = await uploadImage(file, folder);
      
      if (result.success) {
        setImage(result.url);
        if (onImageUpload) {
          onImageUpload({
            url: result.url,
            publicId: result.publicId
          });
        }
      } else {
        setError(result.error || 'Failed to upload image');
      }
    } catch (err) {
      setError('Error uploading image: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileChange(e.target.files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current.click();
  };

  const handleRemoveImage = () => {
    setImage(null);
    if (onImageUpload) {
      onImageUpload(null);
    }
  };

  return (
    <UploadContainer elevation={1}>
      {!image ? (
        <DropZone
          isDragActive={isDragActive}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={handleButtonClick}
        >
          {isUploading ? (
            <CircularProgress size={40} />
          ) : (
            <>
              <CloudUploadIcon color="primary" sx={{ fontSize: 48, mb: 2 }} />
              <Typography variant="body1" align="center" gutterBottom>
                Drag and drop an image here, or click to select
              </Typography>
              <Typography variant="caption" color="textSecondary" align="center">
                Supported formats: JPG, PNG, GIF (Max size: 5MB)
              </Typography>
              {error && (
                <Typography variant="body2" color="error" align="center" sx={{ mt: 1 }}>
                  {error}
                </Typography>
              )}
            </>
          )}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            style={{ display: 'none' }}
          />
        </DropZone>
      ) : (
        <PreviewContainer>
          <PreviewImage src={image} alt="Uploaded preview" />
          <DeleteButton size="small" onClick={handleRemoveImage}>
            <DeleteIcon fontSize="small" />
          </DeleteButton>
        </PreviewContainer>
      )}
      
      {image && (
        <Button
          variant="outlined"
          color="primary"
          startIcon={<AddPhotoAlternateIcon />}
          onClick={handleButtonClick}
          sx={{ mt: 2 }}
        >
          Change Image
        </Button>
      )}
    </UploadContainer>
  );
};

export default ImageUploader;
