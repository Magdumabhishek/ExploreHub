/**
 * Google Maps API Service
 * Provides utility functions for interacting with Google Maps APIs
 */

import { loadGoogleMapsScript, isGoogleMapsLoaded } from '../utils/scriptLoader';

// API Key from environment variables
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

/**
 * Ensure Google Maps API is loaded before making calls
 * @returns {Promise} - Promise resolving when Google Maps API is loaded
 */
const ensureGoogleMapsLoaded = async () => {
  if (!isGoogleMapsLoaded()) {
    try {
      await loadGoogleMapsScript(GOOGLE_MAPS_API_KEY, ['places', 'geometry']);
    } catch (error) {
      console.error('Failed to load Google Maps API:', error);
      throw new Error('Google Maps API failed to load');
    }
  }
  return window.google.maps;
};

/**
 * Get nearby places based on location and type
 * @param {Object} location - {lat, lng} object
 * @param {number} radius - Search radius in meters
 * @param {string} type - Optional place type (e.g., 'restaurant', 'tourist_attraction')
 * @param {string} placeId - Optional Google Place ID to use as reference point
 * @returns {Promise} - Promise resolving to nearby places
 */
const getNearbyPlaces = async (location, radius = 5000, type = null, placeId = null) => {
  try {
    console.log('getNearbyPlaces called with:', { location, radius, type, placeId });
    
    await ensureGoogleMapsLoaded();
    console.log('Google Maps API loaded successfully');
    
    // This would typically be a direct API call, but for browser-based apps
    // we'll use the Places service from the Maps JavaScript API
    return new Promise((resolve, reject) => {
      // Create a map div for the PlacesService
      const mapDiv = document.createElement('div');
      mapDiv.style.width = '100px';
      mapDiv.style.height = '100px';
      mapDiv.style.position = 'absolute';
      mapDiv.style.top = '-9999px';
      mapDiv.style.left = '-9999px';
      document.body.appendChild(mapDiv);
      let cleanedUp = false;
      const cleanup = () => {
        if (!cleanedUp && mapDiv && mapDiv.parentNode) {
          mapDiv.parentNode.removeChild(mapDiv);
          cleanedUp = true;
        }
      };
      try {
        console.log('Creating map for PlacesService');
        const map = new window.google.maps.Map(mapDiv, {
          center: location && location.lat && location.lng 
            ? new window.google.maps.LatLng(location.lat, location.lng) 
            : new window.google.maps.LatLng(0, 0),
          zoom: 15,
        });
        
        console.log('Creating PlacesService with map element');
        const service = new window.google.maps.places.PlacesService(map);
        console.log('PlacesService created successfully');

        const request = {
          radius
        };
        
        // Only add type if it's provided
        if (type) {
          request.type = type;
        }

        // Use either location coordinates or placeId as the center point
        if (placeId) {
          console.log('Using placeId for location bias:', placeId);
          request.locationBias = { placeId };
        } else if (location) {
          console.log('Using coordinates for location:', location);
          // Ensure location is a proper LatLng object
          if (typeof location.lat === 'function' && typeof location.lng === 'function') {
            request.location = location;
          } else {
            request.location = new window.google.maps.LatLng(location.lat, location.lng);
          }
          console.log('Location set in request:', request.location);
        } else {
          console.error('Neither location nor placeId provided');
          cleanup();
          reject(new Error('Either location or placeId must be provided'));
          return;
        }
        
        console.log('Sending nearbySearch request with params:', request);
        service.nearbySearch(
          request,
          (results, status) => {
            console.log('nearbySearch response status:', status);
            try {
              if (status === window.google.maps.places.PlacesServiceStatus.OK) {
                console.log('nearbySearch successful, results:', results.length);
                // Add distance to each place if we have a location
                if (location && results.length > 0) {
                  console.log('Adding distance to places');
                  results.forEach(place => {
                    if (place.geometry && place.geometry.location) {
                      const placeLocation = place.geometry.location;
                      place.distance = window.google.maps.geometry.spherical.computeDistanceBetween(
                        new window.google.maps.LatLng(location.lat, location.lng),
                        placeLocation
                      );
                    }
                  });
                }
                resolve(results);
              } else {
                console.error('Places API error:', status);
                reject(new Error(`Places API error: ${status}`));
              }
            } finally {
              cleanup();
            }
          }
        );
      } catch (err) {
        cleanup();
        reject(err);
      }
    });
  } catch (error) {
    console.error('Error fetching nearby places:', error);
    throw error;
  }
};

/**
 * Search for places by type near a location
 * @param {string} type - Place type (e.g., 'restaurant', 'lodging')
 * @param {Object} location - {lat, lng} object to center the search
 * @param {number} radius - Search radius in meters
 * @returns {Promise} - Promise resolving to search results
 */
const searchNearbyPlaces = async (type, location, radius = 1000) => {
  try {
    await ensureGoogleMapsLoaded();
    return new Promise((resolve, reject) => {
      // Create and append the temporary div for PlacesService
      const mapDiv = document.createElement('div');
      mapDiv.style.width = '100px';
      mapDiv.style.height = '100px';
      mapDiv.style.position = 'absolute';
      mapDiv.style.top = '-9999px';
      mapDiv.style.left = '-9999px';
      document.body.appendChild(mapDiv);
      try {
        const map = new window.google.maps.Map(mapDiv, {
          center: new window.google.maps.LatLng(location.lat, location.lng),
          zoom: 15,
        });
        const service = new window.google.maps.places.PlacesService(map);
        const request = {
          location: new window.google.maps.LatLng(location.lat, location.lng),
          radius: radius,
          type: type
        };
        service.nearbySearch(
          request,
          (results, status) => {
            let cleanedUp = false;
            const cleanup = () => {
              if (!cleanedUp && mapDiv && mapDiv.parentNode) {
                mapDiv.parentNode.removeChild(mapDiv);
                cleanedUp = true;
              }
            };
            try {
              if (status === window.google.maps.places.PlacesServiceStatus.OK) {
                resolve(results);
              } else {
                console.warn(`Places API returned status: ${status}`);
                resolve([]); // Return empty array instead of rejecting
              }
            } finally {
              cleanup();
            }
          }
        );
      } catch (err) {
        if (mapDiv && mapDiv.parentNode) {
          mapDiv.parentNode.removeChild(mapDiv);
        }
        reject(err);
      }
    });
  } catch (error) {
    console.error('Error searching nearby places:', error);
    return []; // Return empty array on error
  }
};

/**
 * Get place details using Place ID
 * @param {string} placeId - Google Place ID
 * @returns {Promise} - Promise resolving to place details
 */
const getPlaceDetails = async (placeId) => {
  try {
    console.log('Getting place details for:', placeId);
    await ensureGoogleMapsLoaded();
    
    return new Promise((resolve, reject) => {
      // Create a map div for the PlacesService
      const mapDiv = document.createElement('div');
      mapDiv.style.width = '100px';
      mapDiv.style.height = '100px';
      mapDiv.style.position = 'absolute';
      mapDiv.style.top = '-9999px';
      mapDiv.style.left = '-9999px';
      document.body.appendChild(mapDiv);
      
      // Create a map for the PlacesService
      const map = new window.google.maps.Map(mapDiv, {
        center: new window.google.maps.LatLng(0, 0),
        zoom: 15,
      });
      
      const service = new window.google.maps.places.PlacesService(map);
      
      const request = {
        placeId,
        fields: [
          'name',
          'rating',
          'formatted_address',
          'formatted_phone_number',
          'geometry',
          'opening_hours',
          'website',
          'photos',
          'reviews',
          'price_level',
          'types',
          'user_ratings_total',
          'vicinity',
          'url',
          'international_phone_number',
          'address_components'
        ]
      };
      
      let cleanedUp = false;
      const cleanup = () => {
        if (!cleanedUp && mapDiv && mapDiv.parentNode) {
          mapDiv.parentNode.removeChild(mapDiv);
          cleanedUp = true;
        }
      };
      service.getDetails(request, (place, status) => {
        try {
          if (status === window.google.maps.places.PlacesServiceStatus.OK) {
            console.log('Place details retrieved successfully:', place);
            // Ensure photos have proper getUrl function
            if (place.photos && place.photos.length > 0) {
              place.photos = place.photos.map(photo => {
                // If getUrl is not a function, create one
                if (typeof photo.getUrl !== 'function') {
                  const originalGetUrl = photo.getUrl;
                  photo.getUrl = (options = { maxWidth: 800, maxHeight: 600 }) => {
                    if (typeof originalGetUrl === 'string') {
                      return originalGetUrl;
                    }
                    // Create a fallback URL using the photo reference if available
                    if (photo.photo_reference) {
                      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${options.maxWidth}&photoreference=${photo.photo_reference}&key=${GOOGLE_MAPS_API_KEY}`;
                    }
                    return 'https://via.placeholder.com/800x600?text=No+Image+Available';
                  };
                }
                return photo;
              });
            }
            resolve(place);
          } else {
            console.error('Place details error:', status);
            reject(new Error(`Place details error: ${status}`));
          }
        } finally {
          cleanup();
        }
      });
    });
  } catch (error) {
    console.error('Error getting place details:', error);
    throw error;
  }
}

/**
 * Get additional photos for a place using Place ID
 * @param {string} placeId - Google Place ID
 * @param {number} maxResults - Maximum number of photos to return
 * @returns {Promise} - Promise resolving to array of photo objects
 */
const getPlacePhotos = async (placeId, maxResults = 10) => {
  try {
    console.log('Getting additional photos for place:', placeId);
    await ensureGoogleMapsLoaded();
    
    return new Promise((resolve, reject) => {
      // Create a map div for the PlacesService
      const mapDiv = document.createElement('div');
      mapDiv.style.width = '100px';
      mapDiv.style.height = '100px';
      mapDiv.style.position = 'absolute';
      mapDiv.style.top = '-9999px';
      mapDiv.style.left = '-9999px';
      document.body.appendChild(mapDiv);
      
      // Create a map for the PlacesService
      const map = new window.google.maps.Map(mapDiv, {
        center: new window.google.maps.LatLng(0, 0),
        zoom: 15,
      });
      
      const service = new window.google.maps.places.PlacesService(map);
      
      const request = {
        placeId,
        fields: ['photos']
      };
      
      service.getDetails(request, (place, status) => {
        // Clean up the DOM element
        document.body.removeChild(mapDiv);
        
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
          if (place && place.photos && place.photos.length > 0) {
            // Limit the number of photos to maxResults
            const photos = place.photos.slice(0, maxResults);
            resolve(photos);
          } else {
            resolve([]);
          }
        } else {
          console.warn(`Places API returned status: ${status}`);
          resolve([]); // Return empty array instead of rejecting
        }
      });
    });
  } catch (error) {
    console.error('Error fetching place photos:', error);
    return []; // Return empty array on error
  }
};

/**
 * Calculate route between two points
 * @param {Object} origin - {lat, lng} object or place ID
 * @param {Object} destination - {lat, lng} object or place ID
 * @param {string} travelMode - Mode of travel (DRIVING, WALKING, BICYCLING, TRANSIT)
 * @param {Array} waypoints - Optional array of waypoints
 * @param {boolean} optimizeWaypoints - Whether to optimize waypoint order
 * @param {Object} options - Additional route options
 * @returns {Promise} - Promise resolving to route details
 */
const calculateRoute = async (
  origin, 
  destination, 
  travelMode = 'DRIVING',
  waypoints = [],
  optimizeWaypoints = false,
  options = {}
) => {
  try {
    await ensureGoogleMapsLoaded();
    
    return new Promise((resolve, reject) => {
      const directionsService = new window.google.maps.DirectionsService();
      
      const request = {
        origin,
        destination,
        travelMode: window.google.maps.TravelMode[travelMode],
        optimizeWaypoints,
        ...options
      };
      
      // Add waypoints if provided
      if (waypoints && waypoints.length > 0) {
        request.waypoints = waypoints.map(waypoint => ({
          location: waypoint,
          stopover: true
        }));
      }
      
      // Add additional options
      if (options.alternatives) request.provideRouteAlternatives = true;
      if (options.avoidTolls) request.avoidTolls = true;
      if (options.avoidHighways) request.avoidHighways = true;
      if (options.avoidFerries) request.avoidFerries = true;
      if (options.unitSystem) {
        request.unitSystem = options.unitSystem === 'IMPERIAL' 
          ? window.google.maps.UnitSystem.IMPERIAL 
          : window.google.maps.UnitSystem.METRIC;
      }
      if (options.transitOptions) request.transitOptions = options.transitOptions;
      if (options.drivingOptions) request.drivingOptions = options.drivingOptions;

      directionsService.route(
        request,
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK) {
            resolve(result);
          } else {
            reject(new Error(`Directions API error: ${status}`));
          }
        }
      );
    });
  } catch (error) {
    console.error('Error calculating route:', error);
    throw error;
  }
};

/**
 * Get user's current location
 * @param {Object} options - Geolocation options
 * @returns {Promise} - Promise resolving to {lat, lng} object
 */
/**
 * Get user's current location with improved accuracy and diagnostics
 * @param {Object} options - Geolocation options
 * @param {Function} onDiagnostic - Optional callback for reporting position/accuracy
 * @returns {Promise} - Promise resolving to {lat, lng, accuracy, ...}
 */
const getCurrentLocation = async (options = {}, onDiagnostic = null) => {
  try {
    // Helper to wrap getCurrentPosition in a promise
    const tryGetPosition = (geoOptions, attemptLabel) => {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          const err = new Error('Geolocation is not supported by this browser');
          if (onDiagnostic) onDiagnostic({ error: err, attemptLabel });
          reject(err);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords = position.coords;
            console.log(`[Geolocation] Success (${attemptLabel}):`, position);
            if (onDiagnostic) {
              onDiagnostic({
                lat: coords.latitude,
                lng: coords.longitude,
                accuracy: coords.accuracy,
                timestamp: position.timestamp,
                attemptLabel,
                warning: coords.accuracy > 100 ? `Warning: Low accuracy (${coords.accuracy} meters)` : undefined
              });
            }
            if (coords.accuracy > 100) {
              console.warn(`[Geolocation] Warning: Reported accuracy is low (${coords.accuracy} meters)`);
            }
            resolve({
              lat: coords.latitude,
              lng: coords.longitude,
              accuracy: coords.accuracy,
              timestamp: position.timestamp,
              debug: position
            });
          },
          (error) => {
            console.error(`[Geolocation] Error (${attemptLabel}):`, error);
            if (onDiagnostic) onDiagnostic({ error, attemptLabel });
            reject(error);
          },
          geoOptions
        );
      });
    };

    // Always use best-practice geolocation options unless explicitly overridden by user
    // First try: High accuracy, long timeout (60s)
    const defaultHighAccuracy = { enableHighAccuracy: true, timeout: 60000, maximumAge: 0 };
    const defaultLowAccuracy = { enableHighAccuracy: false, timeout: 120000, maximumAge: 0 };
    try {
      return await tryGetPosition({ ...defaultHighAccuracy, ...options }, 'high accuracy');
    } catch (err) {
      // If timeout, try again with low accuracy and even longer timeout (120s)
      if (err.code === 3) { // TIMEOUT
        try {
          return await tryGetPosition({ ...defaultLowAccuracy, ...options }, 'low accuracy fallback');
        } catch (err2) {
          if (onDiagnostic) onDiagnostic({ error: err2, attemptLabel: 'low accuracy fallback' });
          throw new Error(`Geolocation error (fallback): ${err2.message} (code: ${err2.code})`);
        }
      } else {
        if (onDiagnostic) onDiagnostic({ error: err, attemptLabel: 'high accuracy' });
        throw new Error(`Geolocation error: ${err.message} (code: ${err.code})`);
      }
    }
  } catch (error) {
    console.error('Error getting current location:', error);
    if (onDiagnostic) onDiagnostic({ error, attemptLabel: 'final catch' });
    throw error;
  }
};

/**
 * Start watching user's location for navigation
 * @param {Function} successCallback - Called when location updates
 * @param {Function} errorCallback - Called on error
 * @param {Object} options - Geolocation options
 * @returns {number} - Watch ID to stop watching with clearWatch
 */
const watchUserLocation = (successCallback, errorCallback, options = {}) => {
  if (!navigator.geolocation) {
    errorCallback(new Error('Geolocation is not supported by this browser'));
    return null;
  }

  return navigator.geolocation.watchPosition(
    (position) => {
      successCallback({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp
      });
    },
    (error) => {
      errorCallback(new Error(`Geolocation error: ${error.message}`));
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
      ...options
    }
  );
};

/**
 * Stop watching user's location
 * @param {number} watchId - Watch ID from watchUserLocation
 */
const clearLocationWatch = (watchId) => {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
};

/**
 * Geocode an address to coordinates
 * @param {string} address - Address to geocode
 * @returns {Promise} - Promise resolving to {lat, lng} object
 */
const geocodeAddress = async (address) => {
  try {
    await ensureGoogleMapsLoaded();
    
    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();

      geocoder.geocode(
        { address },
        (results, status) => {
          if (status === window.google.maps.GeocoderStatus.OK && results[0]) {
            const location = results[0].geometry.location;
            resolve({
              lat: location.lat(),
              lng: location.lng(),
              formattedAddress: results[0].formatted_address,
              placeId: results[0].place_id
            });
          } else {
            reject(new Error(`Geocoding error: ${status}`));
          }
        }
      );
    });
  } catch (error) {
    console.error('Error geocoding address:', error);
    throw error;
  }
};

/**
 * Reverse geocode coordinates to address
 * @param {Object} location - {lat, lng} object
 * @returns {Promise} - Promise resolving to address details
 */
const reverseGeocode = async (location) => {
  try {
    await ensureGoogleMapsLoaded();
    
    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();
      const latlng = new window.google.maps.LatLng(location.lat, location.lng);

      geocoder.geocode(
        { location: latlng },
        (results, status) => {
          if (status === window.google.maps.GeocoderStatus.OK && results[0]) {
            resolve({
              address: results[0].formatted_address,
              placeId: results[0].place_id,
              addressComponents: results[0].address_components,
              results
            });
          } else {
            reject(new Error(`Reverse geocoding error: ${status}`));
          }
        }
      );
    });
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    throw error;
  }
};

/**
 * Initialize Autocomplete for a search input
 * @param {HTMLElement} inputElement - Input element for autocomplete
 * @param {Object} options - Autocomplete options
 * @returns {Object} - Google Maps Autocomplete object
 */
const initAutocomplete = (inputElement, options = {}) => {
  if (!window.google || !inputElement) {
    console.error('Google Maps API not loaded or input element not provided');
    return null;
  }

  const defaultOptions = {
    types: ['geocode', 'establishment'],
    componentRestrictions: { country: [] },
    fields: ['place_id', 'geometry', 'name', 'formatted_address']
  };

  const autocomplete = new window.google.maps.places.Autocomplete(
    inputElement,
    { ...defaultOptions, ...options }
  );

  return autocomplete;
};

/**
 * Initialize Places Autocomplete with better options for location search
 * @param {Object} autocompleteRef - Reference to the autocomplete object
 * @param {Object} options - Custom options for the autocomplete
 * @returns {void}
 */
const initPlacesAutocomplete = (autocompleteRef, options = {}) => {
  if (!autocompleteRef) {
    console.error('Autocomplete reference is required');
    return;
  }

  try {
    // Default options for location search
    const defaultOptions = {
      types: ['(cities)'],
      componentRestrictions: { country: [] }, // No country restriction
      fields: ['address_components', 'formatted_address', 'geometry', 'name', 'place_id'],
    };

    // Merge default options with custom options
    const mergedOptions = { ...defaultOptions, ...options };
    
    // Apply options to autocomplete
    autocompleteRef.setOptions(mergedOptions);
    
    console.log('Places Autocomplete initialized with options:', mergedOptions);
  } catch (error) {
    console.error('Error initializing Places Autocomplete:', error);
  }
};

/**
 * Get place details from an autocomplete selection
 * @param {Object} autocompleteRef - Reference to the autocomplete object
 * @returns {Object|null} - Place details or null if error
 */
const getSelectedPlace = (autocompleteRef) => {
  if (!autocompleteRef) {
    console.error('Autocomplete reference is required');
    return null;
  }

  try {
    const place = autocompleteRef.getPlace();
    
    if (!place || !place.formatted_address) {
      console.warn('No place selected or missing address information');
      return null;
    }
    
    return place;
  } catch (error) {
    console.error('Error getting selected place:', error);
    return null;
  }
};

/**
 * Calculate the distance between two points
 * @param {Object} origin - {lat, lng} object
 * @param {Object} destination - {lat, lng} object
 * @returns {number} - Distance in meters
 */
const calculateDistance = (origin, destination) => {
  if (!window.google) {
    console.error('Google Maps API not loaded');
    return null;
  }

  const originLatLng = new window.google.maps.LatLng(origin.lat, origin.lng);
  const destinationLatLng = new window.google.maps.LatLng(destination.lat, destination.lng);

  return window.google.maps.geometry.spherical.computeDistanceBetween(
    originLatLng,
    destinationLatLng
  );
};

/**
 * Calculate the bearing between two points
 * @param {Object} origin - {lat, lng} object
 * @param {Object} destination - {lat, lng} object
 * @returns {number} - Bearing in degrees (0-360)
 */
const calculateBearing = (origin, destination) => {
  if (!window.google) {
    console.error('Google Maps API not loaded');
    return null;
  }

  const originLatLng = new window.google.maps.LatLng(origin.lat, origin.lng);
  const destinationLatLng = new window.google.maps.LatLng(destination.lat, destination.lng);

  return window.google.maps.geometry.spherical.computeHeading(
    originLatLng,
    destinationLatLng
  );
};

/**
 * Check if user is on route
 * @param {Object} userLocation - {lat, lng} object
 * @param {Array} routePath - Array of {lat, lng} objects representing the route
 * @param {number} tolerance - Distance tolerance in meters
 * @returns {boolean} - Whether user is on route
 */
const isUserOnRoute = (userLocation, routePath, tolerance = 50) => {
  if (!window.google || !userLocation || !routePath || !routePath.length) {
    return false;
  }

  // Find the closest point on the route to the user
  let minDistance = Infinity;
  
  for (let i = 0; i < routePath.length; i++) {
    const distance = calculateDistance(userLocation, routePath[i]);
    if (distance < minDistance) {
      minDistance = distance;
    }
  }
  
  return minDistance <= tolerance;
};

/**
 * Get next navigation instruction based on user location
 * @param {Object} userLocation - {lat, lng} object
 * @param {Object} route - Route object from calculateRoute
 * @param {number} currentStepIndex - Current step index
 * @returns {Object} - Next instruction and updated step index
 */
const getNextNavigationInstruction = (userLocation, route, currentStepIndex = 0) => {
  if (!window.google || !userLocation || !route || !route.routes || !route.routes[0]) {
    return { instruction: null, stepIndex: currentStepIndex };
  }
  
  const legs = route.routes[0].legs;
  if (!legs || !legs[0] || !legs[0].steps) {
    return { instruction: null, stepIndex: currentStepIndex };
  }
  
  const steps = legs[0].steps;
  if (currentStepIndex >= steps.length) {
    return { instruction: "You have arrived at your destination", stepIndex: steps.length };
  }
  
  // Get current step
  const currentStep = steps[currentStepIndex];
  const endLocation = {
    lat: currentStep.end_location.lat(),
    lng: currentStep.end_location.lng()
  };
  
  // Calculate distance to end of current step
  const distanceToEndOfStep = calculateDistance(userLocation, endLocation);
  
  // If user is close to the end of the current step, move to next step
  if (distanceToEndOfStep < 30) {
    if (currentStepIndex + 1 < steps.length) {
      return {
        instruction: steps[currentStepIndex + 1].instructions,
        distance: steps[currentStepIndex + 1].distance.text,
        duration: steps[currentStepIndex + 1].duration.text,
        stepIndex: currentStepIndex + 1
      };
    } else {
      return { 
        instruction: "You have arrived at your destination",
        distance: "0 m",
        duration: "0 min",
        stepIndex: steps.length 
      };
    }
  }
  
  // User is still on current step
  return {
    instruction: currentStep.instructions,
    distance: `${Math.round(distanceToEndOfStep)} m`,
    duration: currentStep.duration.text,
    stepIndex: currentStepIndex
  };
};

/**
 * Get URL for a place photo using the photo reference
 * @param {string} photoReference - Photo reference from Google Places API
 * @param {number} maxWidth - Maximum width of the image
 * @param {number} maxHeight - Maximum height of the image (optional)
 * @returns {string} - URL for the photo
 */
const getPhotoUrl = (photoReference, maxWidth = 400, maxHeight = null) => {
  if (!photoReference) {
    return 'https://via.placeholder.com/400x300?text=No+Image+Available';
  }

  let url = `https://maps.googleapis.com/maps/api/place/photo?photoreference=${photoReference}&key=${GOOGLE_MAPS_API_KEY}&maxwidth=${maxWidth}`;
  
  if (maxHeight) {
    url += `&maxheight=${maxHeight}`;
  }
  
  return url;
};

// Export all functions as a service object
export const googleMapsService = {
  getNearbyPlaces,
  searchNearbyPlaces,
  getPlaceDetails,
  getPlacePhotos,
  calculateRoute,
  getCurrentLocation,
  watchUserLocation,
  clearLocationWatch,
  geocodeAddress,
  reverseGeocode,
  initAutocomplete,
  initPlacesAutocomplete,
  getSelectedPlace,
  calculateDistance,
  calculateBearing,
  isUserOnRoute,
  getNextNavigationInstruction,
  getPhotoUrl,
  ensureGoogleMapsLoaded
};
