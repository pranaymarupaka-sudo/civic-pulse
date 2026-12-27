import { useState, useCallback } from 'react';
import { DEFAULT_MAP_CENTER } from '../constants';

/**
 * Wraps the Browser Geolocation API with loading, error, and fallback handling.
 */
export function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestLocation = useCallback((useFallbackOnError = true) => {
    if (!navigator.geolocation) {
      const msg = 'Geolocation is not supported by your browser.';
      setError(msg);
      if (useFallbackOnError) {
        setLocation({ ...DEFAULT_MAP_CENTER, isFallback: true });
      }
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy || 0),
          isFallback: false,
        });
        setLoading(false);
      },
      (geoError) => {
        let message = 'Unable to retrieve your location.';
        if (geoError.code === 1) {
          message = 'Location permission denied. Using default city center coordinates.';
        } else if (geoError.code === 2) {
          message = 'Location information is unavailable.';
        } else if (geoError.code === 3) {
          message = 'Location request timed out.';
        }
        setError(message);
        if (useFallbackOnError) {
          setLocation({ ...DEFAULT_MAP_CENTER, isFallback: true });
        }
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  return { location, loading, error, requestLocation, setLocation };
}
