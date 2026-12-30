import { useCallback, useState } from 'react';

type GeolocationState = {
  loading: boolean;
  error: string | null;
  coords: { lat: number; lng: number } | null;
};

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    loading: false,
    error: null,
    coords: null,
  });

  const requestLocation = useCallback((): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setState({ loading: false, error: 'unsupported', coords: null });
        resolve(null);
        return;
      }
      setState((prev) => ({ ...prev, loading: true, error: null }));
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setState({ loading: false, error: null, coords });
          resolve(coords);
        },
        (err) => {
          setState({ loading: false, error: err.message || 'denied', coords: null });
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }, []);

  return { ...state, requestLocation };
}
