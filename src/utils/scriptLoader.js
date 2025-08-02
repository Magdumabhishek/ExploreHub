/**
 * Utility for loading external scripts
 */

// Keep track of script loading status
const scriptStatus = {
  googleMaps: {
    loaded: false,
    loading: false,
    callbacks: []
  }
};

/**
 * Load Google Maps API script with required libraries
 * @param {string} apiKey - Google Maps API key
 * @param {Array} libraries - Array of libraries to load (e.g., ['places', 'geometry'])
 * @returns {Promise} - Promise that resolves when script is loaded
 */
export const loadGoogleMapsScript = (apiKey, libraries = ['places', 'geometry']) => {
  return new Promise((resolve, reject) => {
    // If already loaded, resolve immediately
    if (window.google && window.google.maps) {
      scriptStatus.googleMaps.loaded = true;
      return resolve(window.google.maps);
    }
    
    // If loading in progress, add to callback queue
    if (scriptStatus.googleMaps.loading) {
      scriptStatus.googleMaps.callbacks.push({ resolve, reject });
      return;
    }
    
    // Set loading flag
    scriptStatus.googleMaps.loading = true;
    
    // Create script element
    const script = document.createElement('script');
    const librariesParam = libraries.join(',');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=${librariesParam}&callback=googleMapsCallback`;
    script.async = true;
    script.defer = true;
    
    // Define callback function
    window.googleMapsCallback = () => {
      scriptStatus.googleMaps.loaded = true;
      scriptStatus.googleMaps.loading = false;
      
      // Resolve this promise
      resolve(window.google.maps);
      
      // Resolve any pending promises
      scriptStatus.googleMaps.callbacks.forEach(callback => callback.resolve(window.google.maps));
      scriptStatus.googleMaps.callbacks = [];
    };
    
    // Handle errors
    script.onerror = (error) => {
      scriptStatus.googleMaps.loading = false;
      console.error('Error loading Google Maps API:', error);
      
      // Reject this promise
      reject(new Error('Failed to load Google Maps API'));
      
      // Reject any pending promises
      scriptStatus.googleMaps.callbacks.forEach(callback => 
        callback.reject(new Error('Failed to load Google Maps API'))
      );
      scriptStatus.googleMaps.callbacks = [];
    };
    
    // Add script to document
    document.head.appendChild(script);
  });
};

/**
 * Check if Google Maps API is loaded
 * @returns {boolean} - Whether Google Maps API is loaded
 */
export const isGoogleMapsLoaded = () => {
  return !!(window.google && window.google.maps);
};
