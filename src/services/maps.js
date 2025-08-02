// Google Maps service for ExploreHub
import { Loader } from '@googlemaps/js-api-loader';

// Get Google Maps API key from environment variables
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// Create a loader instance with API key and libraries
const loader = new Loader({
  apiKey: GOOGLE_MAPS_API_KEY,
  version: 'weekly',
  libraries: ['places'],
  language: 'en',
});

// Cache for map instances to avoid recreating maps
const mapInstances = new Map();

// Maps service with utility functions
const mapsService = {
  // Load Google Maps API
  loadGoogleMapsApi: async () => {
    try {
      // Check if API key is missing
      if (!GOOGLE_MAPS_API_KEY) {
        console.warn('Google Maps API key is missing. Maps functionality will be limited.');
      }
      
      const google = await loader.load();
      return google;
    } catch (error) {
      console.error('Error loading Google Maps API:', error);
      throw new Error('Failed to load Google Maps API. Please check your API key and internet connection.');
    }
  },

  // Create a new map instance
  createMap: async (elementId, options = {}) => {
    try {
      // Check if we already have this map instance
      if (mapInstances.has(elementId)) {
        return mapInstances.get(elementId);
      }

      const google = await mapsService.loadGoogleMapsApi();
      
      // Default options
      const defaultOptions = {
        center: { lat: 20, lng: 0 }, // Default center (can be overridden)
        zoom: 2,                     // Default zoom level
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          }
        ]
      };
      
      // Create map with merged options
      const mapOptions = { ...defaultOptions, ...options };
      const mapElement = document.getElementById(elementId);
      
      if (!mapElement) {
        throw new Error(`Element with ID "${elementId}" not found`);
      }
      
      const map = new google.maps.Map(mapElement, mapOptions);
      
      // Store map instance for reuse
      mapInstances.set(elementId, map);
      
      return map;
    } catch (error) {
      console.error('Error creating map:', error);
      throw error;
    }
  },

  // Add markers to a map for multiple places
  addPlaceMarkers: async (map, places) => {
    try {
      if (!places || places.length === 0) {
        console.warn('No places provided to add markers');
        return { markers: [], infoWindows: [] };
      }
      
      const google = await mapsService.loadGoogleMapsApi();
      const bounds = new google.maps.LatLngBounds();
      const markers = [];
      const infoWindows = [];
      
      // Create markers for each place
      places.forEach(place => {
        // Skip places without coordinates
        if (!place.coordinates || !place.coordinates.lat || !place.coordinates.lng) {
          console.warn(`Place "${place.name}" has no valid coordinates, skipping marker`);
          return;
        }
        
        const position = {
          lat: parseFloat(place.coordinates.lat),
          lng: parseFloat(place.coordinates.lng)
        };
        
        // Create marker
        const marker = new google.maps.Marker({
          position,
          map,
          title: place.name,
          animation: google.maps.Animation.DROP
        });
        
        // Create info window content
        const contentString = `
          <div style="padding: 8px; max-width: 300px;">
            <h3 style="font-size: 16px; font-weight: bold; margin-bottom: 8px;">${place.name}</h3>
            <div style="font-size: 14px; color: #666; margin-bottom: 8px;">${place.location || ''}</div>
            ${place.type ? `<div style="font-size: 14px; color: #666; margin-bottom: 8px;">${place.type}</div>` : ''}
            ${place.rating ? `
              <div style="display: flex; align-items: center; margin-bottom: 8px;">
                <span style="color: #f8c51c;">★</span>
                <span style="margin-left: 4px;">${place.rating}</span>
                ${place.reviews ? `<span style="font-size: 12px; color: #666; margin-left: 4px;">(${place.reviews})</span>` : ''}
              </div>
            ` : ''}
            ${place.image ? `
              <img src="${place.image}" alt="${place.name}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 4px; margin-bottom: 8px;">
            ` : ''}
            ${place.id ? `<a href="/explore/${place.id}" style="color: #1976d2; font-size: 14px; text-decoration: none;">View Details</a>` : ''}
          </div>
        `;
        
        // Create info window
        const infoWindow = new google.maps.InfoWindow({
          content: contentString,
          maxWidth: 300
        });
        
        // Add click event to marker
        marker.addListener('click', () => {
          // Close all other info windows
          infoWindows.forEach(iw => iw.close());
          
          // Open this info window
          infoWindow.open(map, marker);
        });
        
        // Extend bounds to include this marker
        bounds.extend(position);
        
        // Save marker and info window
        markers.push(marker);
        infoWindows.push(infoWindow);
      });
      
      // Fit map to bounds if we have markers
      if (markers.length > 0) {
        map.fitBounds(bounds);
        
        // If only one marker, zoom out a bit
        if (markers.length === 1) {
          const listener = google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
            map.setZoom(Math.min(15, map.getZoom()));
          });
        }
      }
      
      return { markers, infoWindows };
    } catch (error) {
      console.error('Error adding place markers:', error);
      return { markers: [], infoWindows: [] };
    }
  },

  // Geocode an address to get coordinates
  geocodeAddress: async (address) => {
    try {
      if (!address) {
        throw new Error('No address provided for geocoding');
      }
      
      const google = await mapsService.loadGoogleMapsApi();
      const geocoder = new google.maps.Geocoder();
      
      return new Promise((resolve, reject) => {
        geocoder.geocode({ address }, (results, status) => {
          if (status === 'OK' && results[0]) {
            const location = results[0].geometry.location;
            resolve({
              lat: location.lat(),
              lng: location.lng(),
              formattedAddress: results[0].formatted_address
            });
          } else {
            reject(new Error(`Geocoding failed: ${status}`));
          }
        });
      });
    } catch (error) {
      console.error('Error geocoding address:', error);
      throw error;
    }
  },

  // Clear all markers from a map
  clearMarkers: (markers) => {
    if (markers && markers.length) {
      markers.forEach(marker => marker.setMap(null));
    }
  },

  // Clean up map instance when no longer needed
  destroyMap: (elementId) => {
    if (mapInstances.has(elementId)) {
      mapInstances.delete(elementId);
    }
  }
};

export default mapsService;
