/**
 * Cloudinary service for image and video upload and management
 * This service provides functions to interact with Cloudinary API
 * 
 * NOTE: This version includes a mock implementation for demo purposes
 * that doesn't require an actual Cloudinary account
 */

import axios from 'axios';

// Mock Cloudinary configuration
const USE_MOCK = true; // Set to false to use actual Cloudinary API
const cloudName = 'explorehub';
const uploadPreset = 'ml_default';

// Media type constants
const MEDIA_TYPES = {
  IMAGE: 'image',
  VIDEO: 'video',
  AUTO: 'auto'
};

// File size limits
const FILE_SIZE_LIMITS = {
  IMAGE: 10 * 1024 * 1024, // 10MB
  VIDEO: 50 * 1024 * 1024  // 50MB
};

/**
 * Upload a file (image or video) to Cloudinary with progress tracking
 * @param {File} file - The file to upload
 * @param {string} folder - Optional folder name to organize uploads
 * @param {string} resourceType - Type of resource ('image' or 'video')
 * @param {Function} onProgress - Optional callback for upload progress (receives percentage)
 * @returns {Promise} - Promise with upload result
 */
export const uploadMedia = async (file, folder = 'explorehub', resourceType = 'auto', onProgress = null) => {
  try {
    // Validate file
    if (!file) {
      throw new Error('No file provided for upload');
    }

    // Determine resource type based on file mime type or parameter
    const fileType = resourceType === MEDIA_TYPES.AUTO ? 
      (file.type.includes('video') ? MEDIA_TYPES.VIDEO : MEDIA_TYPES.IMAGE) : 
      resourceType;
    
    // Validate file size
    const maxSize = fileType === MEDIA_TYPES.VIDEO ? FILE_SIZE_LIMITS.VIDEO : FILE_SIZE_LIMITS.IMAGE;
    if (file.size > maxSize) {
      throw new Error(`File size exceeds the maximum allowed size (${fileType === MEDIA_TYPES.VIDEO ? '50MB' : '10MB'})`);
    }

    // If using mock implementation
    if (USE_MOCK) {
      return await mockCloudinaryUpload(file, folder, fileType, onProgress);
    }
    
    // Real Cloudinary implementation
    // Prepare form data
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('cloud_name', cloudName);
    formData.append('folder', folder);
    
    // Add timestamp and tags
    const timestamp = Math.floor(Date.now() / 1000);
    formData.append('timestamp', timestamp);
    formData.append('tags', 'explorehub,user-upload');

    // Create upload request with progress tracking
    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${cloudName}/${fileType}/upload`,
      formData,
      {
        onUploadProgress: (progressEvent) => {
          if (onProgress && typeof onProgress === 'function') {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percentCompleted);
          }
        }
      }
    );

    // Process successful response
    return {
      success: true,
      data: response.data,
      url: response.data.secure_url,
      publicId: response.data.public_id,
      resourceType: fileType,
      format: response.data.format,
      width: response.data.width,
      height: response.data.height,
      duration: response.data.duration || null, // For videos
      bytes: response.data.bytes,
      createdAt: response.data.created_at
    };
  } catch (error) {
    console.error(`Error uploading ${resourceType} to Cloudinary:`, error);
    return {
      success: false,
      error: error.response?.data?.error?.message || error.message || `Failed to upload ${resourceType}`,
      details: error.response?.data || null
    };
  }
};

/**
 * Mock Cloudinary upload for demo purposes
 * @param {File} file - The file to upload
 * @param {string} folder - Folder name
 * @param {string} fileType - Type of file (image or video)
 * @param {Function} onProgress - Progress callback
 * @returns {Promise} - Promise with mock upload result
 */
const mockCloudinaryUpload = async (file, folder, fileType, onProgress) => {
  return new Promise((resolve) => {
    // Create a FileReader to get a data URL for preview
    const reader = new FileReader();
    
    reader.onload = () => {
      // Simulate upload progress
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 5;
        if (onProgress) onProgress(progress);
        
        if (progress >= 100) {
          clearInterval(progressInterval);
          
          // Generate a random ID
          const randomId = Math.random().toString(36).substring(2, 15);
          
          // Create mock response
          setTimeout(() => {
            resolve({
              success: true,
              url: reader.result, // Use the data URL as the image URL
              publicId: `${folder}/${randomId}`,
              resourceType: fileType,
              format: file.name.split('.').pop(),
              width: fileType === MEDIA_TYPES.IMAGE ? 800 : 640,
              height: fileType === MEDIA_TYPES.IMAGE ? 600 : 480,
              duration: fileType === MEDIA_TYPES.VIDEO ? 15 : null,
              bytes: file.size,
              createdAt: new Date().toISOString()
            });
          }, 500);
        }
      }, 100);
    };
    
    reader.onerror = () => {
      resolve({
        success: false,
        error: 'Failed to read file'
      });
    };
    
    // Read the file as a data URL
    reader.readAsDataURL(file);
  });
};

/**
 * Upload an image to Cloudinary with progress tracking
 * @param {File} file - The file to upload
 * @param {string} folder - Optional folder name to organize uploads
 * @param {Function} onProgress - Optional callback for upload progress
 * @returns {Promise} - Promise with upload result
 */
export const uploadImage = async (file, folder = 'explorehub', onProgress = null) => {
  return uploadMedia(file, folder, MEDIA_TYPES.IMAGE, onProgress);
};

/**
 * Upload a video to Cloudinary with progress tracking
 * @param {File} file - The video file to upload
 * @param {string} folder - Optional folder name to organize uploads
 * @param {Function} onProgress - Optional callback for upload progress
 * @returns {Promise} - Promise with upload result
 */
export const uploadVideo = async (file, folder = 'explorehub', onProgress = null) => {
  return uploadMedia(file, folder, MEDIA_TYPES.VIDEO, onProgress);
};

/**
 * Delete an image from Cloudinary
 * @param {string} publicId - The public ID of the image to delete
 * @returns {Promise} - Promise with deletion result
 */
export const deleteImage = async (publicId) => {
  try {
    // Note: Deleting images securely should be done through your backend
    // This is a simplified example for frontend demonstration
    const timestamp = Math.round(new Date().getTime() / 1000);
    
    // In a real app, the signature should be generated on the server
    // This is just for demonstration purposes
    console.log('To delete an image, send a request to your backend with publicId:', publicId);
    
    return {
      success: true,
      message: 'Image deletion should be handled by backend'
    };
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
    return {
      success: false,
      error: error.message || 'Failed to delete image'
    };
  }
};

/**
 * Get a transformed image URL from Cloudinary
 * @param {string} publicId - The public ID of the image
 * @param {Object} options - Transformation options
 * @returns {string} - Transformed image URL
 */
export const getTransformedImageUrl = (publicId, options = {}) => {
  if (!publicId) return '';
  
  const {
    width = 500,
    height = 500,
    crop = 'fill',
    quality = 'auto',
    format = 'auto',
    effect = null,
    background = null
  } = options;
  
  let transformations = `c_${crop},w_${width},h_${height},q_${quality},f_${format}`;
  
  if (effect) transformations += `,e_${effect}`;
  if (background) transformations += `,b_${background}`;
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformations}/${publicId}`;
};

/**
 * Create a Cloudinary image tag with responsive behavior
 * @param {string} publicId - The public ID of the image
 * @param {string} alt - Alt text for the image
 * @returns {string} - HTML for responsive image
 */
export const getResponsiveImageTag = (publicId, alt = 'Responsive image') => {
  if (!publicId) return '';
  
  return `<img 
    src="https://res.cloudinary.com/${cloudName}/image/upload/${publicId}" 
    srcset="
      https://res.cloudinary.com/${cloudName}/image/upload/w_400/${publicId} 400w,
      https://res.cloudinary.com/${cloudName}/image/upload/w_800/${publicId} 800w,
      https://res.cloudinary.com/${cloudName}/image/upload/w_1200/${publicId} 1200w
    "
    sizes="(max-width: 600px) 400px, (max-width: 1200px) 800px, 1200px"
    alt="${alt}"
    loading="lazy"
  />`;
};

/**
 * Get a video URL from Cloudinary with optional transformations
 * @param {string} publicId - The public ID of the video
 * @param {Object} options - Transformation options
 * @returns {string} - Transformed video URL
 */
export const getVideoUrl = (publicId, options = {}) => {
  if (!publicId) return '';
  
  const {
    width = 640,
    height = 360,
    crop = 'fill',
    quality = 'auto'
  } = options;
  
  return `https://res.cloudinary.com/${cloudName}/video/upload/c_${crop},w_${width},h_${height},q_${quality}/${publicId}`;
};

/**
 * Check if a file is valid for upload
 * @param {File} file - The file to check
 * @param {string} type - The expected file type ('image' or 'video')
 * @returns {Object} - Validation result with success and error message
 */
export const validateFileForUpload = (file, type = MEDIA_TYPES.IMAGE) => {
  if (!file) {
    return { valid: false, error: 'No file selected' };
  }
  
  // Check file type
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  
  if (type === MEDIA_TYPES.IMAGE && !isImage) {
    return { valid: false, error: 'Selected file is not an image' };
  }
  
  if (type === MEDIA_TYPES.VIDEO && !isVideo) {
    return { valid: false, error: 'Selected file is not a video' };
  }
  
  // Check file size
  const maxSize = type === MEDIA_TYPES.VIDEO ? FILE_SIZE_LIMITS.VIDEO : FILE_SIZE_LIMITS.IMAGE;
  if (file.size > maxSize) {
    return { 
      valid: false, 
      error: `File size exceeds the maximum allowed size (${type === MEDIA_TYPES.VIDEO ? '50MB' : '10MB'})` 
    };
  }
  
  return { valid: true };
};

export default {
  uploadImage,
  uploadVideo,
  uploadMedia,
  deleteImage,
  getTransformedImageUrl,
  getResponsiveImageTag,
  getVideoUrl,
  validateFileForUpload,
  MEDIA_TYPES,
  FILE_SIZE_LIMITS
};
