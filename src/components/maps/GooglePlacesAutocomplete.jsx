import React, { useEffect, useRef, useState } from 'react';
import { Box, TextField, Paper, Typography, List, ListItem, ListItemText, ListItemIcon, CircularProgress } from '@mui/material';
import { FaMapMarkerAlt, FaSearch, FaHistory } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

/**
 * GooglePlacesAutocomplete component for location search with Google Places API
 * @param {Object} props Component props
 * @param {Function} props.onPlaceSelect Callback when a place is selected
 * @param {string} props.placeholder Placeholder text for the search input
 * @param {boolean} props.fullWidth Whether the input should take full width
 * @param {string} props.variant TextField variant (outlined, filled, standard)
 * @param {Object} props.inputProps Additional props for the TextField
 */
const GooglePlacesAutocomplete = ({
  onPlaceSelect,
  placeholder = 'Search for a place',
  fullWidth = true,
  variant = 'outlined',
  inputProps = {}
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const autocompleteRef = useRef(null);
  const inputRef = useRef(null);
  const sessionToken = useRef(null);
  const navigate = useNavigate();

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (!window.google) return;

    // Create a new session token for billing optimization
    sessionToken.current = new window.google.maps.places.AutocompleteSessionToken();

    // Load recent searches from localStorage
    const savedSearches = localStorage.getItem('recentPlaceSearches');
    if (savedSearches) {
      try {
        setRecentSearches(JSON.parse(savedSearches).slice(0, 5));
      } catch (error) {
        console.error('Error parsing recent searches:', error);
      }
    }

    return () => {
      // Clean up
      sessionToken.current = null;
    };
  }, []);

  // Handle input change
  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);

    if (!value.trim()) {
      setPredictions([]);
      setShowSuggestions(false);
      return;
    }

    // Show recent searches immediately when user starts typing
    if (value.length === 1) {
      setShowSuggestions(true);
      return;
    }

    // Fetch predictions from Google Places Autocomplete
    fetchPredictions(value);
  };

  // Fetch predictions from Google Places API
  const fetchPredictions = (input) => {
    if (!window.google || !input.trim()) return;

    setLoading(true);
    setShowSuggestions(true);

    const autocompleteService = new window.google.maps.places.AutocompleteService();
    
    autocompleteService.getPlacePredictions(
      {
        input,
        sessionToken: sessionToken.current,
        types: ['geocode', 'establishment', '(regions)'],
        componentRestrictions: { country: 'us' } // Restrict to US, remove or change as needed
      },
      (results, status) => {
        setLoading(false);
        
        if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
          setPredictions(results);
        } else {
          setPredictions([]);
        }
      }
    );
  };

  // Handle place selection
  const handlePlaceSelect = (prediction) => {
    if (!window.google) return;

    setLoading(true);
    
    // Get place details
    const placesService = new window.google.maps.places.PlacesService(
      document.createElement('div')
    );
    
    placesService.getDetails(
      {
        placeId: prediction.place_id,
        fields: ['name', 'geometry', 'formatted_address', 'place_id'],
        sessionToken: sessionToken.current
      },
      (place, status) => {
        setLoading(false);
        
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
          // Save to recent searches
          saveToRecentSearches({
            name: place.name || prediction.description,
            placeId: place.place_id,
            description: place.formatted_address || prediction.description
          });
          
          // Clear input and suggestions
          setSearchTerm('');
          setPredictions([]);
          setShowSuggestions(false);
          
          // Create a new session token for the next search
          sessionToken.current = new window.google.maps.places.AutocompleteSessionToken();
          
          // Call the callback with the selected place
          if (onPlaceSelect) {
            onPlaceSelect(place);
          } else {
            // Default behavior: navigate to place details
            navigate(`/place/${place.place_id}`);
          }
        }
      }
    );
  };

  // Save to recent searches
  const saveToRecentSearches = (place) => {
    // Get existing searches
    let searches = [];
    try {
      const saved = localStorage.getItem('recentPlaceSearches');
      if (saved) {
        searches = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error parsing recent searches:', error);
    }
    
    // Remove duplicates
    searches = searches.filter(item => item.placeId !== place.placeId);
    
    // Add new search to beginning
    searches.unshift(place);
    
    // Keep only the most recent 5 searches
    searches = searches.slice(0, 5);
    
    // Save to localStorage
    localStorage.setItem('recentPlaceSearches', JSON.stringify(searches));
    
    // Update state
    setRecentSearches(searches);
  };

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Handle focus on input
  const handleFocus = () => {
    if (searchTerm.trim() || recentSearches.length > 0) {
      setShowSuggestions(true);
    }
  };

  // Handle key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && predictions.length > 0) {
      handlePlaceSelect(predictions[0]);
    }
  };

  return (
    <Box ref={autocompleteRef} className="relative w-full">
      <TextField
        ref={inputRef}
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onKeyPress={handleKeyPress}
        placeholder={placeholder}
        fullWidth={fullWidth}
        variant={variant}
        InputProps={{
          startAdornment: <FaSearch className="mr-2 text-gray-500" />,
          endAdornment: loading ? <CircularProgress size={20} /> : null,
          ...inputProps
        }}
        className="bg-white rounded-lg"
      />
      
      {showSuggestions && (
        <Paper className="absolute z-10 mt-1 w-full shadow-lg max-h-96 overflow-auto">
          <List>
            {/* Predictions from Google Places */}
            {predictions.length > 0 ? (
              predictions.map((prediction) => (
                <ListItem 
                  key={prediction.place_id}
                  button
                  onClick={() => handlePlaceSelect(prediction)}
                  className="hover:bg-gray-100"
                >
                  <ListItemIcon>
                    <FaMapMarkerAlt className="text-primary-600" />
                  </ListItemIcon>
                  <ListItemText 
                    primary={prediction.structured_formatting?.main_text || prediction.description}
                    secondary={prediction.structured_formatting?.secondary_text}
                  />
                </ListItem>
              ))
            ) : searchTerm.trim() && !loading ? (
              <ListItem>
                <ListItemText primary="No results found" />
              </ListItem>
            ) : null}
            
            {/* Recent searches */}
            {!searchTerm.trim() && recentSearches.length > 0 && (
              <>
                <ListItem>
                  <Typography variant="subtitle2" color="textSecondary">
                    Recent Searches
                  </Typography>
                </ListItem>
                
                {recentSearches.map((place) => (
                  <ListItem 
                    key={place.placeId}
                    button
                    onClick={() => handlePlaceSelect(place)}
                    className="hover:bg-gray-100"
                  >
                    <ListItemIcon>
                      <FaHistory className="text-gray-500" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={place.name}
                      secondary={place.description}
                    />
                  </ListItem>
                ))}
              </>
            )}
          </List>
        </Paper>
      )}
    </Box>
  );
};

export default GooglePlacesAutocomplete;
