import { useState, useEffect } from 'react';

/**
 * Custom hook to dynamically load an external script
 * @param {string} src - The source URL of the script to load
 * @returns {string} - The status of the script loading process: 'idle', 'loading', 'ready', or 'error'
 */
export const useScript = (src) => {
  // Keep track of the script status
  const [status, setStatus] = useState(src ? 'loading' : 'idle');

  useEffect(() => {
    // If no source is provided, do nothing
    if (!src) {
      setStatus('idle');
      return;
    }

    // Check if the script already exists in the document
    let script = document.querySelector(`script[src="${src}"]`);

    if (!script) {
      // Create a new script element if it doesn't exist
      script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.setAttribute('data-status', 'loading');
      document.body.appendChild(script);

      // Store the status as an attribute on the script element
      const setAttributeFromEvent = (event) => {
        script.setAttribute(
          'data-status',
          event.type === 'load' ? 'ready' : 'error'
        );
      };

      script.addEventListener('load', setAttributeFromEvent);
      script.addEventListener('error', setAttributeFromEvent);
    } else {
      // If the script already exists, use its current status
      setStatus(script.getAttribute('data-status'));
    }

    // Event handler to update status in state when script status changes
    const setStateFromEvent = (event) => {
      setStatus(event.type === 'load' ? 'ready' : 'error');
    };

    // Add event listeners
    script.addEventListener('load', setStateFromEvent);
    script.addEventListener('error', setStateFromEvent);

    // Remove event listeners on cleanup
    return () => {
      if (script) {
        script.removeEventListener('load', setStateFromEvent);
        script.removeEventListener('error', setStateFromEvent);
      }
    };
  }, [src]); // Only re-run effect if script src changes

  return status;
};
