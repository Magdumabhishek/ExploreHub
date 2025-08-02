import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { 
  Box, 
  CircularProgress, 
  Typography, 
  Button, 
  ButtonGroup, 
  Paper, 
  IconButton, 
  Fab, 
  Tooltip,
  Chip,
  Divider,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import DirectionsTransitIcon from '@mui/icons-material/DirectionsTransit';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import ExploreIcon from '@mui/icons-material/Explore';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import TurnLeftIcon from '@mui/icons-material/TurnLeft';
import TurnRightIcon from '@mui/icons-material/TurnRight';
import UTurnLeftIcon from '@mui/icons-material/UTurnLeft';
import UTurnRightIcon from '@mui/icons-material/UTurnRight';
import MergeIcon from '@mui/icons-material/Merge';
import RoundaboutLeftIcon from '@mui/icons-material/RoundaboutLeft';
import ForkLeftIcon from '@mui/icons-material/ForkLeft';
import ForkRightIcon from '@mui/icons-material/ForkRight';
import { googleMapsService } from '../../services/googleMapsService';

const PlaceDetailMap = forwardRef(({
  place, 
  userLocation, 
  navigationMode = false,
  setNavigationMode,
  travelMode = 'DRIVING',
  setTravelMode,
  setRoute,
  setSteps,
  setRouteError,
  setAlertMessage,
  setRemainingInfo,
  onArrival,
  onStepChange
}, ref) => {
  const mapContainerRef = useRef(null);
  const [map, setMap] = useState(null);
  const [directionsService, setDirectionsService] = useState(null);
  const [directionsRenderer, setDirectionsRenderer] = useState(null);
  const [userMarker, setUserMarker] = useState(null);
  const [placeMarker, setPlaceMarker] = useState(null);
  const [accuracyCircle, setAccuracyCircle] = useState(null);
  const [watchId, setWatchId] = useState(null);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [currentHeading, setCurrentHeading] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentLeg, setCurrentLeg] = useState(0);
  const [remainingDistance, setRemainingDistance] = useState(null);
  const [remainingTime, setRemainingTime] = useState(null);
  const [nextManeuver, setNextManeuver] = useState(null);
  const [fallbackPolyline, setFallbackPolyline] = useState(null);
  const [compassMode, setCompassMode] = useState(false);
  const [routeSteps, setRouteSteps] = useState([]);
  const [routeLegs, setRouteLegs] = useState([]);
  const [arrivalThreshold, setArrivalThreshold] = useState(20); // meters
  const [stepDistanceThreshold, setStepDistanceThreshold] = useState(30); // meters
  const [zoom, setZoom] = useState(15);
  const [mapInitialized, setMapInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    centerOnUser: () => {
      if (map && currentPosition) {
        map.panTo(currentPosition);
      }
    },
    toggleCompassMode: () => {
      setCompassMode(!compassMode);
    },
    zoomIn: () => {
      if (map) {
        map.setZoom(map.getZoom() + 1);
        setZoom(map.getZoom() + 1);
      }
    },
    zoomOut: () => {
      if (map) {
        map.setZoom(map.getZoom() - 1);
        setZoom(map.getZoom() - 1);
      }
    },
    resetMap: () => {
      if (map && place && place.geometry && place.geometry.location) {
        map.setCenter(place.geometry.location);
        map.setZoom(15);
        setZoom(15);
        setCompassMode(false);
      }
    }
  }));

  // Initialize map when component mounts
  useEffect(() => {
    if (!mapInitialized && window.google && window.google.maps && mapContainerRef.current && place) {
      initMap();
    }
  }, [window.google, mapContainerRef.current, place, mapInitialized]);

  // Update map when place changes
  useEffect(() => {
    if (map && place && place.geometry && place.geometry.location) {
      updatePlaceMarker();
    }
  }, [map, place]);

  // Update user marker when user location changes
  useEffect(() => {
    if (map && userLocation) {
      updateUserMarker();
    }
  }, [map, userLocation]);

  // Handle navigation mode changes
  useEffect(() => {
    if (map && navigationMode) {
      console.log('Navigation mode activated with map');
      
      // Ensure we have directions service and renderer
      if (!directionsService && window.google && window.google.maps) {
        console.log('Creating directions service for navigation');
        const newService = new window.google.maps.DirectionsService();
        setDirectionsService(newService);
      }
      
      if (!directionsRenderer && window.google && window.google.maps) {
        console.log('Creating directions renderer for navigation');
        const newRenderer = new window.google.maps.DirectionsRenderer({
          map: map,
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: '#0066FF',
            strokeWeight: 7,
            strokeOpacity: 0.9
          }
        });
        setDirectionsRenderer(newRenderer);
      }
      
      // Start tracking user location
      startTracking();
      
      // Calculate route if we have all required components
      if (directionsService && directionsRenderer && userLocation && place) {
        console.log('Calculating route in navigation mode change');
        
        // Get place coordinates
        const placeLat = typeof place.geometry?.location?.lat === 'function' 
          ? place.geometry.location.lat() 
          : place.geometry?.location?.lat;
        
        const placeLng = typeof place.geometry?.location?.lng === 'function'
          ? place.geometry.location.lng()
          : place.geometry?.location?.lng;
        
        if (placeLat && placeLng) {
          calculateRoute(userLocation, { lat: placeLat, lng: placeLng }, travelMode);
        }
      }
    } else if (!navigationMode) {
      // Exit navigation mode
      stopTracking();
      if (directionsRenderer) {
        clearRoute();
      }
      if (typeof setNavigationMode === 'function') {
        setNavigationMode(false);
      }
    }
  }, [navigationMode, map, directionsService, directionsRenderer, userLocation, place, travelMode]);

  // Update map orientation in compass mode
  useEffect(() => {
    if (map && compassMode && currentHeading !== null) {
      map.setHeading(currentHeading);
    } else if (map && !compassMode) {
      map.setHeading(0);
    }
  }, [compassMode, currentHeading, map]);

  // Check if user has reached the next step in the route
  useEffect(() => {
    if (navigationMode && currentPosition && routeSteps.length > 0 && currentStep < routeSteps.length) {
      checkStepProgress();
    }
  }, [navigationMode, currentPosition, routeSteps, currentStep]);

  // Check if user has reached the destination
  useEffect(() => {
    if (navigationMode && currentPosition && place && place.geometry && place.geometry.location) {
      checkArrival();
    }
  }, [navigationMode, currentPosition, place]);

  // Draw a direct line between origin and destination as fallback
  const drawFallbackRoute = (originLocation, destinationLocation) => {
    if (!window.google || !window.google.maps || !map) {
      console.error('Google Maps not loaded, cannot draw fallback route');
      return;
    }
    
    console.log('Drawing fallback route as direct line');
    
    // Remove any existing fallback polyline
    if (fallbackPolyline && fallbackPolyline.getMap()) {
      fallbackPolyline.setMap(null);
    }
    
    // Create a new polyline
    const newPolyline = new window.google.maps.Polyline({
      path: [
        originLocation,
        destinationLocation
      ],
      geodesic: true,
      strokeColor: '#0066FF',
      strokeOpacity: 0.9,
      strokeWeight: 7
    });
    
    // Add the polyline to the map
    newPolyline.setMap(map);
    setFallbackPolyline(newPolyline);
    
    // Calculate straight-line distance and estimated time
    const distance = googleMapsService.calculateDistance(originLocation, destinationLocation);
    const distanceInKm = distance / 1000;
    const estimatedTimeInSeconds = distanceInKm * 60 * 2; // Rough estimate: 30 km/h average speed
    
    // Format distance and time for display
    const formattedDistance = {
      text: `${distanceInKm.toFixed(1)} km`,
      value: distance
    };
    
    const formattedTime = {
      text: `${Math.ceil(estimatedTimeInSeconds / 60)} mins`,
      value: estimatedTimeInSeconds
    };
    
    // Update state with estimated values
    setRemainingDistance(formattedDistance);
    setRemainingTime(formattedTime);
    
    // Update parent component
    if (typeof setRemainingInfo === 'function') {
      setRemainingInfo({
        distance: formattedDistance,
        time: formattedTime
      });
    }
  };

  // Calculate and display route
  useEffect(() => {
    if (navigationMode && userLocation && place && map) {
      calculateRoute(userLocation, place, travelMode);
    }
  }, [navigationMode, userLocation, place, travelMode, map]);

  // Initialize the map
  const initMap = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if Google Maps API is loaded
      if (!window.google || !window.google.maps) {
        console.error('Google Maps API not loaded');
        setError('Google Maps API not loaded. Please refresh the page.');
        setLoading(false);
        return;
      }

      // Validate place data
      if (!place || !place.geometry || !place.geometry.location) {
        console.error('Invalid place data:', place);
        setError('Invalid place data. Cannot display map.');
        setLoading(false);
        return;
      }

      // Get place coordinates, handling both function and direct value formats
      const placeLat = typeof place.geometry?.location?.lat === 'function' 
        ? place.geometry.location.lat() 
        : place.geometry?.location?.lat;
      
      const placeLng = typeof place.geometry?.location?.lng === 'function'
        ? place.geometry.location.lng()
        : place.geometry?.location?.lng;

      if (!placeLat || !placeLng) {
        console.error('Invalid place coordinates:', { place });
        setError('Invalid place coordinates. Cannot display map.');
        setLoading(false);
        return;
      }

      // Create map instance
      const mapOptions = {
        center: { lat: placeLat, lng: placeLng },
        zoom: 15,
        mapTypeId: window.google.maps.MapTypeId.ROADMAP,
        mapTypeControl: true,
        fullscreenControl: true,
        streetViewControl: true,
        zoomControl: true
      };
      
      console.log('Creating map with options:', mapOptions);
      const newMap = new window.google.maps.Map(mapContainerRef.current, mapOptions);
      setMap(newMap);
      
      // Add place marker
      const marker = new window.google.maps.Marker({
        position: { lat: placeLat, lng: placeLng },
        map: newMap,
        title: place.name || 'Selected Place',
        icon: {
          url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
        },
        animation: window.google.maps.Animation.DROP,
        zIndex: 1
      });
      
      setPlaceMarker(marker);
      
      // Create directions service and renderer
      console.log('Creating directions service');
      const service = new window.google.maps.DirectionsService();
      setDirectionsService(service);
      
      // Add info window
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 10px; max-width: 300px;">
            <h3 style="margin-top: 0; margin-bottom: 5px;">${place.name}</h3>
            <p style="margin-top: 5px; margin-bottom: 5px;">${place.vicinity || place.formatted_address}</p>
            ${place.rating ? `
              <div style="display: flex; align-items: center; margin-top: 5px;">
                <span style="font-weight: bold; margin-right: 5px;">${place.rating}</span>
                <span style="color: #FFD700;">★</span>
                <span style="margin-left: 5px;">(${place.user_ratings_total || 0} reviews)</span>
              </div>
            ` : ''}
          </div>
        `
      });
      
      marker.addListener('click', () => {
        infoWindow.open(newMap, marker);
      });
      
      // Open info window by default if not in navigation mode
      if (!navigationMode) {
        infoWindow.open(newMap, marker);
      }
      
      // Initialize directions renderer
      const renderer = new window.google.maps.DirectionsRenderer({
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: '#1976D2',
          strokeWeight: 5
        }
      });
      
      renderer.setMap(newMap);
      setDirectionsRenderer(renderer);
      
      // If user location is available, add user marker and calculate route
      if (userLocation) {
        const userMarker = new window.google.maps.Marker({
          position: userLocation,
          map: newMap,
          title: 'Your Location',
          icon: {
            path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 6,
            fillColor: '#4285F4',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
            rotation: currentHeading
          }
        });
        
        setUserMarker(userMarker);
        
        // Fit bounds to include both markers
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(marker.getPosition());
        bounds.extend(userMarker.getPosition());
        newMap.fitBounds(bounds);
        
        // Calculate route if in navigation mode
        if (navigationMode) {
          calculateRoute(userLocation, { lat: placeLat, lng: placeLng }, travelMode);
        }
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error initializing map:', error);
      setError(`Error initializing map: ${error.message}`);
      setLoading(false);
    }
  };

  // Update place marker
  const updatePlaceMarker = (mapInstance = map) => {
    if (!mapInstance || !place || !place.geometry || !place.geometry.location) return;
    
    // Remove existing marker
    if (placeMarker) placeMarker.setMap(null);
    
    // Create new marker
    const marker = new window.google.maps.Marker({
      position: place.geometry.location,
      map: mapInstance,
      title: place.name,
      icon: {
        url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
        scaledSize: new window.google.maps.Size(40, 40)
      },
      animation: window.google.maps.Animation.DROP,
      zIndex: 1
    });
    
    setPlaceMarker(marker);
  };

  // Update user marker
  const updateUserMarker = (mapInstance = map) => {
    if (!mapInstance || !userLocation) return;
    
    // Handle different formats of location object
    const position = {
      lat: userLocation.lat || userLocation.latitude || 0,
      lng: userLocation.lng || userLocation.longitude || 0
    };
    
    // Validate position has valid coordinates
    if (!position.lat || !position.lng || 
        isNaN(position.lat) || isNaN(position.lng)) {
      console.error('Invalid user location:', userLocation);
      return;
    }
    
    // Remove existing marker
    if (userMarker) userMarker.setMap(null);
    
    // Create new marker
    const marker = new window.google.maps.Marker({
      position: position,
      map: mapInstance,
      title: 'Your Location',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        fillColor: '#4285F4',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
        scale: 8
      },
      zIndex: 2
    });
    
    setUserMarker(marker);
    setCurrentPosition(position);
    
    // Center map on user location if in navigation mode
    if (navigationMode) {
      mapInstance.panTo(position);
    }
  };

  // Start tracking user location
  const startTracking = () => {
    if (navigator.geolocation) {
      // Show tracking notification
      if (typeof setAlertMessage === 'function') {
        setAlertMessage('Live navigation started. Following your location...');
      } else {
        console.log('Live navigation started. Following your location...');
      }
      
      // Clear existing watch
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
      
      // Start new watch with high accuracy
      const id = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, heading, speed, accuracy } = position.coords;
          
          console.log(`Location update: [${latitude}, ${longitude}], heading: ${heading}°, speed: ${speed}m/s, accuracy: ${accuracy}m`);
          
          const newPosition = {
            lat: latitude,
            lng: longitude
          };
          
          // Update user marker position
          if (userMarker) {
            userMarker.setPosition(newPosition);
            
            // Add accuracy circle if it doesn't exist
            if (!accuracyCircle && map) {
              const circle = new window.google.maps.Circle({
                map: map,
                center: newPosition,
                radius: accuracy,
                strokeColor: '#4285F4',
                strokeOpacity: 0.5,
                strokeWeight: 1,
                fillColor: '#4285F4',
                fillOpacity: 0.15,
                zIndex: 1
              });
              setAccuracyCircle(circle);
            } else if (accuracyCircle) {
              // Update existing accuracy circle
              accuracyCircle.setCenter(newPosition);
              accuracyCircle.setRadius(accuracy);
            }
          } else {
            // Create marker if it doesn't exist
            const marker = new window.google.maps.Marker({
              position: newPosition,
              map: map,
              title: 'Your Location',
              icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
                scale: 8
              },
              zIndex: 2
            });
            
            setUserMarker(marker);
            
            // Create accuracy circle
            if (map) {
              const circle = new window.google.maps.Circle({
                map: map,
                center: newPosition,
                radius: accuracy,
                strokeColor: '#4285F4',
                strokeOpacity: 0.5,
                strokeWeight: 1,
                fillColor: '#4285F4',
                fillOpacity: 0.15,
                zIndex: 1
              });
              setAccuracyCircle(circle);
            }
          }
          
          // Update current position
          setCurrentPosition(newPosition);
          
          // Update heading if available and speed is above threshold (user is moving)
          if (heading !== null && !isNaN(heading) && speed > 1) {
            setCurrentHeading(heading);
            
            // Update user marker rotation to show direction of travel
            if (userMarker) {
              userMarker.setIcon({
                path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
                scale: 6,
                rotation: heading
              });
            }
          }
          
          // Center map on user if in compass mode with appropriate zoom
          if (compassMode && map) {
            map.panTo(newPosition);
            
            // Adjust zoom based on speed for better visibility
            if (speed > 20) { // Fast movement (e.g., driving on highway)
              if (map.getZoom() > 14) map.setZoom(14);
            } else if (speed > 10) { // Medium speed
              if (map.getZoom() > 15) map.setZoom(15);
            } else if (speed > 5) { // Slow movement
              if (map.getZoom() < 16) map.setZoom(16);
            } else { // Very slow or stationary
              if (map.getZoom() < 17) map.setZoom(17);
            }
          }
          
          // Check if we need to update the route steps and arrival
          if (navigationMode) {
            checkStepProgress();
            checkArrival();
          }
        },
        (error) => {
          console.error('Error tracking location:', error);
          if (typeof setAlertMessage === 'function') {
            setAlertMessage(`Location tracking error: ${error.message}. Please check your device settings.`);
          } else {
            console.error(`Location tracking error: ${error.message}. Please check your device settings.`);
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 5000
        }
      );
      
      setWatchId(id);
      
      // Enable compass mode by default for navigation
      setCompassMode(true);
      
      // No voice guidance as requested by user
      console.log('Starting navigation. Please proceed to the highlighted route.');
    } else {
      console.error('Geolocation is not supported by this browser');
      if (typeof setAlertMessage === 'function') {
        setAlertMessage('Geolocation is not supported by your browser. Navigation features will not work.');
      } else {
        console.error('Geolocation is not supported by your browser. Navigation features will not work.');
      }
    }
  };

  // Stop tracking user location
  const stopTracking = () => {
    if (watchId && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
  };

  // Calculate route between user location and place
  const calculateRoute = (origin, destination, mode = travelMode) => {
    console.log('Calculating route with params:', { origin, destination, mode });
    
    // Handle missing parameters
    if (!origin || !destination) {
      console.error('Missing origin or destination for route calculation');
      if (setRouteError) setRouteError('Cannot calculate route: Missing origin or destination');
      return;
    }
    
    // Create directions service if it doesn't exist
    if (!directionsService && window.google && window.google.maps) {
      console.log('Creating new directions service in calculateRoute');
      const newService = new window.google.maps.DirectionsService();
      setDirectionsService(newService);
      
      // We need to wait for state update, so return and let the useEffect handle it
      setTimeout(() => calculateRoute(origin, destination, mode), 200);
      return;
    }
    
    // Ensure we have a directions service
    if (!directionsService) {
      console.error('Directions service not available');
      if (setRouteError) setRouteError('Cannot calculate route: Google Maps service not available');
      return;
    }
    
    // Normalize origin format
    let originLocation = origin;
    if (typeof origin === 'object') {
      originLocation = {
        lat: parseFloat(origin.lat || origin.latitude || 0),
        lng: parseFloat(origin.lng || origin.longitude || 0)
      };
    }
    
    // Validate origin coordinates
    if (!originLocation.lat || !originLocation.lng || 
        isNaN(originLocation.lat) || isNaN(originLocation.lng)) {
      console.error('Invalid origin location:', origin);
      if (setRouteError) setRouteError('Cannot calculate route: Invalid origin location');
      return;
    }
    
    // Normalize destination format
    let destinationLocation = destination;
    if (typeof destination === 'object') {
      if (destination.geometry && destination.geometry.location) {
        // Handle place object with geometry.location
        const loc = destination.geometry.location;
        destinationLocation = {
          lat: typeof loc.lat === 'function' ? loc.lat() : parseFloat(loc.lat),
          lng: typeof loc.lng === 'function' ? loc.lng() : parseFloat(loc.lng)
        };
      } else {
        // Handle simple lat/lng object
        destinationLocation = {
          lat: parseFloat(destination.lat || destination.latitude || 0),
          lng: parseFloat(destination.lng || destination.longitude || 0)
        };
      }
    }
    
    // Validate destination coordinates
    if (!destinationLocation.lat || !destinationLocation.lng || 
        isNaN(destinationLocation.lat) || isNaN(destinationLocation.lng)) {
      console.error('Invalid destination location:', destination);
      if (setRouteError) setRouteError('Cannot calculate route: Invalid destination location');
      return;
    }
    
    console.log('Calculating route with normalized coordinates:', { 
      origin: originLocation, 
      destination: destinationLocation, 
      mode 
    });
    
    console.log('Calculating route with:', { origin: originLocation, destination: destinationLocation, mode });
    
    console.log('Making directions request with:', {
      origin: originLocation,
      destination: destinationLocation,
      travelMode: window.google.maps.TravelMode[mode]
    });
    
    directionsService.route(
      {
        origin: originLocation,
        destination: destinationLocation,
        travelMode: window.google.maps.TravelMode[mode],
        provideRouteAlternatives: false,
        avoidHighways: false,
        avoidTolls: false
      },
      (response, status) => {
        if (status === 'OK') {
          console.log('Route calculation successful!');
          
          // Ensure the directions renderer is attached to the map
          if (directionsRenderer && directionsRenderer.getMap() !== map) {
            directionsRenderer.setMap(map);
          }
          
          // Set the directions on the renderer
          directionsRenderer.setDirections(response);
          
          // Make the route line more visible
          directionsRenderer.setOptions({
            polylineOptions: {
              strokeColor: '#0066FF',
              strokeWeight: 7,
              strokeOpacity: 0.9
            },
            suppressMarkers: true
          });
          
          // Store route information
          if (response.routes && response.routes.length > 0) {
            const route = response.routes[0];
            
            // Store legs and steps
            setRouteLegs(route.legs);
            
            // Flatten steps from all legs
            const allSteps = [];
            route.legs.forEach(leg => {
              if (leg.steps) {
                allSteps.push(...leg.steps);
              }
            });
            
            setRouteSteps(allSteps);
            
            // Update parent component
            if (typeof setRoute === 'function') {
              setRoute(response);
            }
            
            if (typeof setSteps === 'function') {
              setSteps(allSteps);
            }
            
            // Set initial remaining distance and time
            if (route.legs && route.legs.length > 0) {
              setRemainingDistance(route.legs[0].distance);
              setRemainingTime(route.legs[0].duration);
              
              // Set initial next maneuver
              if (route.legs[0].steps && route.legs[0].steps.length > 0) {
                setNextManeuver(route.legs[0].steps[0]);
              }
              
              // Draw a straight line as fallback if the route doesn't show up
              setTimeout(() => {
                if (!directionsRenderer.getDirections()) {
                  drawFallbackRoute(originLocation, destinationLocation);
                }
              }, 1000);
            }
          }
        } else {
          console.error('Directions request failed:', status);
          
          // Draw a straight line as fallback
          drawFallbackRoute(originLocation, destinationLocation);
          
          if (typeof setRouteError === 'function') {
            setRouteError(`Directions request failed due to ${status}. Using direct line instead.`);
          }
        }
      }
    );
  };

  // Clear route
  const clearRoute = () => {
    if (directionsRenderer) {
      // Remove the renderer from the map safely
      if (typeof directionsRenderer.getMap === 'function' && directionsRenderer.getMap()) {
        directionsRenderer.setMap(null);
      }
      directionsRenderer.setDirections({ routes: [] });
    }
    
    setRouteLegs([]);
    setRouteSteps([]);
    setCurrentStep(0);
    setCurrentLeg(0);
    setRemainingDistance(null);
    setRemainingTime(null);
    setNextManeuver(null);
  };

  // Check if user has reached the next step in the route
  const checkStepProgress = () => {
    if (!currentPosition || !routeSteps || routeSteps.length === 0 || currentStep >= routeSteps.length) {
      return;
    }
    
    const step = routeSteps[currentStep];
    
    if (!step || !step.end_location) {
      return;
    }
    
    // Get end location coordinates properly
    const endLat = typeof step.end_location.lat === 'function' ? step.end_location.lat() : step.end_location.lat;
    const endLng = typeof step.end_location.lng === 'function' ? step.end_location.lng() : step.end_location.lng;
    
    // Calculate distance to the end of the current step
    const distance = googleMapsService.calculateDistance(
      { lat: currentPosition.lat, lng: currentPosition.lng },
      { lat: endLat, lng: endLng }
    );
    
    console.log(`Distance to end of step ${currentStep}: ${distance}m (threshold: ${stepDistanceThreshold}m)`);
    
    // If user is close enough to the end of the step, move to the next step
    if (distance < stepDistanceThreshold) {
      const nextStepIndex = currentStep + 1;
      console.log(`Moving to next step: ${nextStepIndex}`);
      
      // Update current step
      setCurrentStep(nextStepIndex);
      
      // Update next maneuver
      if (nextStepIndex < routeSteps.length) {
        setNextManeuver(routeSteps[nextStepIndex]);
        
        // Log next step instructions without voice guidance
        if (routeSteps[nextStepIndex].instructions) {
          const instructions = routeSteps[nextStepIndex].instructions.replace(/<[^>]*>/g, '');
          console.log('Next navigation step:', instructions);
        }
      }
      
      // Notify parent component
      if (onStepChange) {
        onStepChange(nextStepIndex);
      }
    }
    
    // Update remaining distance and time
    updateRemainingInfo();
  };

  // Check if user has reached the destination
  const checkArrival = () => {
    if (!currentPosition || !place || !place.geometry || !place.geometry.location) {
      return;
    }
    
    const destination = place.geometry.location;
    
    // Get destination coordinates properly
    const destLat = typeof destination.lat === 'function' ? destination.lat() : destination.lat;
    const destLng = typeof destination.lng === 'function' ? destination.lng() : destination.lng;
    
    // Calculate distance to destination
    const distance = googleMapsService.calculateDistance(
      { lat: currentPosition.lat, lng: currentPosition.lng },
      { lat: destLat, lng: destLng }
    );
    
    console.log(`Distance to destination: ${distance}m (arrival threshold: ${arrivalThreshold}m)`);
    
    // If user is close enough to the destination, trigger arrival
    if (distance < arrivalThreshold) {
      console.log('Destination reached! Triggering arrival events');
      
      // Stop tracking
      stopTracking();
      
      // Notify parent component
      if (onArrival) {
        onArrival();
      }
      
      // Exit navigation mode
      setNavigationMode(false);
      
      // Show arrival message
      if (typeof setAlertMessage === 'function') {
        setAlertMessage('You have arrived at your destination!');
      } else {
        console.log('You have arrived at your destination!');
      }
      
      // No voice guidance as requested by user
      console.log('You have arrived at your destination');
      
      // Vibrate device if supported
      if (navigator.vibrate) {
        navigator.vibrate([300, 100, 300]);
      }
    }
  };

  // Update remaining distance and time information
  const updateRemainingInfo = () => {
    if (!currentPosition || !place || !place.geometry || !place.geometry.location) {
      return;
    }
    
    // Only recalculate if we have the directions service available
    if (!directionsService) {
      console.log('Directions service not available for updating remaining info');
      return;
    }
    
    // Get current position and destination
    const origin = {
      lat: currentPosition.lat,
      lng: currentPosition.lng
    };
    
    const destination = place.geometry.location;
    const destLat = typeof destination.lat === 'function' ? destination.lat() : destination.lat;
    const destLng = typeof destination.lng === 'function' ? destination.lng() : destination.lng;
    
    // Calculate remaining route
    directionsService.route(
      {
        origin: origin,
        destination: { lat: destLat, lng: destLng },
        travelMode: window.google.maps.TravelMode[travelMode],
        provideRouteAlternatives: false,
        avoidHighways: false,
        avoidTolls: false
      },
      (response, status) => {
        if (status === 'OK' && response.routes && response.routes.length > 0 && 
            response.routes[0].legs && response.routes[0].legs.length > 0) {
          const leg = response.routes[0].legs[0];
          
          // Update remaining distance and time
          setRemainingDistance(leg.distance);
          setRemainingTime(leg.duration);
          
          // Update parent component
          if (typeof setRemainingInfo === 'function') {
            setRemainingInfo({
              distance: leg.distance,
              time: leg.duration
            });
          }
          
          console.log(`Updated remaining info: ${leg.distance.text}, ${leg.duration.text}`);
        } else {
          console.error('Failed to update remaining info:', status);
        }
      }
    );
  };
  
  // Get appropriate icon for maneuver
  const getManeuverIcon = (maneuver) => {
    if (!maneuver) {
      return <ArrowForwardIcon />;
    }
    
    switch (maneuver) {
      case 'turn-right':
        return <TurnRightIcon />;
      case 'turn-left':
        return <TurnLeftIcon />;
      case 'uturn-right':
        return <UTurnRightIcon />;
      case 'uturn-left':
        return <UTurnLeftIcon />;
      case 'keep-right':
        return <ForkRightIcon />;
      case 'keep-left':
        return <ForkLeftIcon />;
      case 'merge':
        return <MergeIcon />;
      case 'roundabout-right':
      case 'roundabout-left':
        return <RoundaboutLeftIcon />;
      case 'straight':
        return <ArrowUpwardIcon />;
      case 'ramp-right':
        return <TurnRightIcon />;
      case 'ramp-left':
        return <TurnLeftIcon />;
      case 'fork-right':
        return <ForkRightIcon />;
      case 'fork-left':
        return <ForkLeftIcon />;
      default:
        return <ArrowForwardIcon />;
    }
  };

  // Toggle compass mode
  const handleToggleCompassMode = () => {
    setCompassMode(!compassMode);
  };

  // Center map on user location
  const handleCenterOnUser = () => {
    if (map && currentPosition) {
      map.panTo(currentPosition);
    }
  };

  // Handle travel mode change
  const handleTravelModeChange = (event, newTravelMode) => {
    if (newTravelMode !== null && setTravelMode) {
      setTravelMode(newTravelMode);
    }
  };

  // Zoom in
  const handleZoomIn = () => {
    if (map) {
      const newZoom = map.getZoom() + 1;
      map.setZoom(newZoom);
      setZoom(newZoom);
    }
  };

  // Zoom out
  const handleZoomOut = () => {
    if (map) {
      const newZoom = map.getZoom() - 1;
      map.setZoom(newZoom);
      setZoom(newZoom);
    }
  };

  return (
    <Box sx={{ position: 'relative', width: '20rem', height: 400 }}>
      {loading && (
        <Box 
          sx={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.7)',
            zIndex: 10
          }}
        >
          <CircularProgress />
        </Box>
      )}
      
      {error && (
        <Box 
          sx={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            zIndex: 10,
            p: 2
          }}
        >
          <Typography color="error" align="center">
            {error}
          </Typography>
        </Box>
      )}
      
      {/* Travel mode selector */}
      {navigationMode && (
        <Box 
          sx={{ 
            position: 'absolute', 
            top: 10, 
            left: '50%', 
            transform: 'translateX(-50%)',
            zIndex: 5,
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            borderRadius: 1,
            p: 0.5
          }}
        >
          <ToggleButtonGroup
            value={travelMode}
            exclusive
            onChange={handleTravelModeChange}
            size="small"
          >
            <ToggleButton value="DRIVING" aria-label="driving">
              <Tooltip title="Driving">
                <DirectionsCarIcon />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="WALKING" aria-label="walking">
              <Tooltip title="Walking">
                <DirectionsWalkIcon />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="BICYCLING" aria-label="bicycling">
              <Tooltip title="Bicycling">
                <DirectionsBikeIcon />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="TRANSIT" aria-label="transit">
              <Tooltip title="Transit">
                <DirectionsTransitIcon />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      )}
      
      {/* Navigation panel */}
      {navigationMode && nextManeuver && (
        <Box 
          sx={{ 
            position: 'absolute', 
            bottom: 20, 
            left: '50%', 
            transform: 'translateX(-50%)', 
            width: '90%', 
            maxWidth: 500
          }}
        >
          <Paper 
            elevation={4} 
            sx={{ 
              p: 2, 
              borderRadius: 2,
              bgcolor: 'rgba(255, 255, 255, 0.95)'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Box 
                sx={{ 
                  mr: 2, 
                  bgcolor: 'primary.main', 
                  color: 'white', 
                  borderRadius: '50%', 
                  width: 50, 
                  height: 50, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {getManeuverIcon(nextManeuver.maneuver)}
              </Box>
              
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography 
                  variant="subtitle1" 
                  component="div" 
                  sx={{ 
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                  dangerouslySetInnerHTML={{ __html: nextManeuver.instructions }}
                />
                
                <Typography variant="body2" color="text.secondary">
                  {nextManeuver.distance?.text || ''}
                </Typography>
              </Box>
            </Box>
            
            <Box 
              sx={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                borderTop: 1,
                borderColor: 'divider',
                pt: 1
              }}
            >
              <Chip 
                label={remainingDistance ? `${remainingDistance.text} remaining` : ''}
                size="small"
                color="primary"
                variant="outlined"
              />
              
              <Chip 
                label={remainingTime ? `${remainingTime.text}` : ''}
                size="small"
                color="secondary"
                variant="outlined"
              />
            </Box>
          </Paper>
        </Box>
      )}
      
      {/* Map controls */}
      <Box
        sx={{
          position: 'absolute',
          right: 10,
          top: 10,
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          gap: 1
        }}
      >
        <Tooltip title="Center on your location">
          <Fab 
            size="small" 
            color="primary" 
            onClick={handleCenterOnUser}
            sx={{ opacity: 0.8 }}
          >
            <MyLocationIcon />
          </Fab>
        </Tooltip>
        
        {navigationMode && (
          <Tooltip title={compassMode ? "Exit compass mode" : "Enter compass mode"}>
            <Fab 
              size="small" 
              color={compassMode ? "secondary" : "default"} 
              onClick={handleToggleCompassMode}
              sx={{ opacity: 0.8 }}
            >
              <ExploreIcon />
            </Fab>
          </Tooltip>
        )}
        
        <Tooltip title="Zoom in">
          <Fab 
            size="small" 
            color="default" 
            onClick={handleZoomIn}
            sx={{ opacity: 0.8 }}
          >
            <AddIcon />
          </Fab>
        </Tooltip>
        
        <Tooltip title="Zoom out">
          <Fab 
            size="small" 
            color="default" 
            onClick={handleZoomOut}
            sx={{ opacity: 0.8 }}
          >
            <RemoveIcon />
          </Fab>
        </Tooltip>
      </Box>
      
      <Box 
        ref={mapContainerRef} 
        sx={{ 
          width: '100%', 
          height: '100%',
          borderRadius: 1,
          overflow: 'hidden'
        }} 
      />
    </Box>
  );
});

PlaceDetailMap.displayName = 'PlaceDetailMap';

export default PlaceDetailMap;
