import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addNewPlace } from '../../redux/slices/placesSlice';
import { fetchCategories } from '../../redux/slices/categorySlice';
import { FaMapMarkerAlt, FaUpload, FaSpinner, FaListUl } from 'react-icons/fa';

const AddPlace = ({ onClose, initialLocation }) => {
  const dispatch = useDispatch();
  const mapRef = useRef(null);
  const fileInputRef = useRef(null);
  const [map, setMap] = useState(null);
  const [marker, setMarker] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [placeData, setPlaceData] = useState({
    name: '',
    description: '',
    location: '',
    coordinates: initialLocation || {
      lat: 20.5937,
      lng: 78.9629
    },
    imageUrl: '',
    categoryId: '',
    approved: false
  });

  // Get categories from Redux store
  const { categories, isLoading: categoriesLoading } = useSelector(state => state.categories);

  // Get address from coordinates using geocoder
  const getAddressFromCoordinates = async (coordinates) => {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await new Promise((resolve, reject) => {
        geocoder.geocode({ location: { lat: parseFloat(coordinates.lat), lng: parseFloat(coordinates.lng) } }, (results, status) => {
          if (status === 'OK' && results && results.length > 0) {
            resolve(results);
          } else {
            reject(status);
          }
        });
      });

      if (response && response[0]) {
        const formattedAddress = response[0].formatted_address;
        console.log('Setting address:', formattedAddress); // Debug log
        setPlaceData(prev => ({
          ...prev,
          location: formattedAddress,
          coordinates: {
            lat: parseFloat(coordinates.lat),
            lng: parseFloat(coordinates.lng)
          }
        }));
      }
    } catch (error) {
      console.error('Geocoding failed:', error);
      // Set coordinates even if geocoding fails
      setPlaceData(prev => ({
        ...prev,
        coordinates: {
          lat: parseFloat(coordinates.lat),
          lng: parseFloat(coordinates.lng)
        }
      }));
    }
  };

  const uploadImageToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'dek3sm88a');
    formData.append('cloud_name', 'dek3sm88a');
    
    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/dek3sm88a/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );
      
      if (!response.ok) {
        throw new Error('Failed to upload image');
      }
      
      const data = await response.json();
      return data.secure_url;
    } catch (error) {
      console.error('Error uploading image to Cloudinary:', error);
      throw error;
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setPreviewImage(previewUrl);

      // Upload to Cloudinary
      const imageUrl = await uploadImageToCloudinary(file);
      setPlaceData(prev => ({
        ...prev,
        imageUrl
      }));
    } catch (error) {
      console.error('Error handling image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  // Fetch categories if not already loaded
  useEffect(() => {
    if (categories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, categories.length]);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || !window.google) return;

    try {
      const map = new window.google.maps.Map(mapRef.current, {
        center: placeData.coordinates,
        zoom: 12,
        mapTypeControl: true,
        fullscreenControl: true,
        streetViewControl: true,
        zoomControl: true
      });

      const marker = new window.google.maps.Marker({
        position: placeData.coordinates,
        map: map,
        draggable: true,
        animation: window.google.maps.Animation.DROP
      });

      // Update coordinates when marker is dragged
      marker.addListener('dragend', async () => {
        const position = marker.getPosition();
        const newCoordinates = {
          lat: position.lat(),
          lng: position.lng()
        };
        console.log('Marker dragged to:', newCoordinates); // Debug log
        await getAddressFromCoordinates(newCoordinates);
      });

      // Add click listener to map
      map.addListener('click', async (e) => {
        const clickedLocation = {
          lat: e.latLng.lat(),
          lng: e.latLng.lng()
        };
        console.log('Map clicked at:', clickedLocation); // Debug log
        marker.setPosition(clickedLocation);
        marker.setAnimation(window.google.maps.Animation.BOUNCE);
        setTimeout(() => {
          marker.setAnimation(null);
        }, 750);
        await getAddressFromCoordinates(clickedLocation);
      });

      setMap(map);
      setMarker(marker);

      // Get initial address if coordinates are provided
      if (initialLocation) {
        console.log('Initial location:', initialLocation); // Debug log
        getAddressFromCoordinates(initialLocation);
      }

      return () => {
        if (marker) {
          window.google.maps.event.clearInstanceListeners(marker);
          marker.setMap(null);
        }
        if (map) {
          window.google.maps.event.clearInstanceListeners(map);
        }
      };
    } catch (error) {
      console.error('Failed to initialize map:', error);
    }
  }, [mapRef, initialLocation]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(addNewPlace(placeData));
    onClose();
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Add New Place</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Name
            </label>
            <input
              type="text"
              value={placeData.name}
              onChange={(e) => setPlaceData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Description
            </label>
            <textarea
              value={placeData.description}
              onChange={(e) => setPlaceData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg"
              rows="3"
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Location
            </label>
            <div className="flex items-center">
              <FaMapMarkerAlt className="text-gray-500 mr-2" />
              <input
                type="text"
                value={placeData.location}
                onChange={(e) => setPlaceData(prev => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
                required
                placeholder="Click on map to select location"
                readOnly
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Category
            </label>
            <div className="flex items-center">
              <FaListUl className="text-gray-500 mr-2" />
              <select
                value={placeData.categoryId}
                onChange={(e) => setPlaceData(prev => ({ ...prev, categoryId: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg"
                required
              >
                <option value="">Select a category</option>
                {categoriesLoading ? (
                  <option disabled>Loading categories...</option>
                ) : (
                  categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Image
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg">
              <div className="space-y-1 text-center">
                {previewImage ? (
                  <div className="relative">
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="mx-auto h-32 w-auto object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewImage(null);
                        setPlaceData(prev => ({ ...prev, imageUrl: '' }));
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="absolute top-0 right-0 -mt-2 -mr-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                      >
                        <span>Upload a file</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          ref={fileInputRef}
                          className="sr-only"
                          accept="image/*"
                          onChange={handleImageChange}
                          disabled={uploading}
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                  </>
                )}
                {uploading && (
                  <div className="flex items-center justify-center">
                    <FaSpinner className="animate-spin mr-2" />
                    <span>Uploading...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Add Place'}
            </button>
          </div>
        </form>

        {/* Map for location selection */}
        <div className="h-[400px] bg-gray-100 rounded-lg overflow-hidden">
          <div ref={mapRef} className="w-full h-full" />
          <p className="text-sm text-gray-500 mt-2 text-center">
            Click on the map or drag the marker to set the location
          </p>
        </div>
      </div>
    </div>
  );
};

export default AddPlace;
