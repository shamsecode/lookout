import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { findNearestCity, getCityCoordinates } from '@/utils/location';

const LOCATION_STORAGE_KEY = '@lookout_user_location_v1';

export type LocationMode = 'all' | 'city' | 'gps';

export interface UserLocationState {
  mode: LocationMode;
  label: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number; // 0 means any distance
}

const DEFAULT_LOCATION: UserLocationState = {
  mode: 'all',
  label: 'All India',
  city: null,
  latitude: null,
  longitude: null,
  radiusKm: 25,
};

async function reverseGeocodeWeb(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=13`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address;
    if (!addr) return null;
    const locality = addr.suburb || addr.neighbourhood || addr.city_district || '';
    const city = addr.city || addr.town || addr.state_district || addr.state || '';
    if (locality && city && locality !== city) return `${locality}, ${city}`;
    return city || locality || null;
  } catch {
    return null;
  }
}

export function useUserLocation() {
  const [location, setLocation] = useState<UserLocationState>(DEFAULT_LOCATION);
  const [detecting, setDetecting] = useState(false);
  const [locationError, setLocationError] = useState('');

  const persist = useCallback((next: UserLocationState) => {
    setLocation(next);
    AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const detectCurrentLocation = useCallback(async (): Promise<UserLocationState | null> => {
    setDetecting(true);
    setLocationError('');

    try {
      let lat: number;
      let lon: number;
      let label: string | null = null;

      if (Platform.OS === 'web') {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          throw new Error('Geolocation is not supported in this browser.');
        }
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 120000,
          });
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
        label = await reverseGeocodeWeb(lat, lon);
      } else {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          throw new Error('Location permission was denied. You can choose your city manually.');
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
        try {
          const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
          if (place) {
            const parts = [place.district || place.subregion, place.city || place.region].filter(
              Boolean
            );
            if (parts.length > 0) label = parts.join(', ');
          }
        } catch {
          // Fall back to nearest city label
        }
      }

      const nearest = findNearestCity(lat, lon);
      const resolvedLabel =
        label || (nearest.distanceKm <= 60 ? `Near ${nearest.city}` : 'Current Location');

      const next: UserLocationState = {
        mode: 'gps',
        label: resolvedLabel,
        city: nearest.distanceKm <= 60 ? nearest.city : null,
        latitude: lat,
        longitude: lon,
        radiusKm: location.radiusKm || 25,
      };
      persist(next);
      return next;
    } catch (err) {
      const code = (err as { code?: number })?.code;
      const msg =
        code === 1
          ? 'Location access was blocked. Allow location in browser settings or pick a city below.'
          : err instanceof Error
            ? err.message
            : 'Unable to detect your location. Please pick a city manually.';
      setLocationError(msg);
      return null;
    } finally {
      setDetecting(false);
    }
  }, [location.radiusKm, persist]);

  // Restore saved location on mount; if GPS was already granted previously, refresh silently
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
        if (active && stored) {
          const parsed = JSON.parse(stored) as UserLocationState;
          if (parsed && parsed.mode) {
            setLocation(parsed);
            return;
          }
        }
        // Silently check if browser/device permission is ALREADY granted
        if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.permissions) {
          try {
            const status = await navigator.permissions.query({
              name: 'geolocation' as PermissionName,
            });
            if (active && status.state === 'granted') {
              detectCurrentLocation();
            }
          } catch {
            // Safari / unsupported permissions API
          }
        } else if (Platform.OS !== 'web') {
          const perm = await Location.getForegroundPermissionsAsync();
          if (active && perm.status === 'granted') {
            detectCurrentLocation();
          }
        }
      } catch {
        // Ignore storage read errors
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCity = useCallback(
    (cityName: string) => {
      setLocationError('');
      const coords = getCityCoordinates(cityName);
      persist({
        mode: 'city',
        label: cityName,
        city: cityName,
        latitude: coords.latitude,
        longitude: coords.longitude,
        radiusKm: location.radiusKm || 25,
      });
    },
    [location.radiusKm, persist]
  );

  const selectAllIndia = useCallback(() => {
    setLocationError('');
    persist({
      mode: 'all',
      label: 'All India',
      city: null,
      latitude: null,
      longitude: null,
      radiusKm: 0,
    });
  }, [persist]);

  const setRadiusKm = useCallback(
    (radiusKm: number) => {
      persist({
        ...location,
        radiusKm,
      });
    },
    [location, persist]
  );

  return {
    location,
    detecting,
    locationError,
    detectCurrentLocation,
    selectCity,
    selectAllIndia,
    setRadiusKm,
  };
}
