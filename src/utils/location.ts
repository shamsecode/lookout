export interface CityCenter {
  city: string;
  state: string;
  latitude: number;
  longitude: number;
}

export const INDIAN_CITY_CENTERS: CityCenter[] = [
  { city: 'Mumbai', state: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { city: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { city: 'New Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  { city: 'Gurugram', state: 'Haryana', latitude: 28.4595, longitude: 77.0266 },
  { city: 'Hyderabad', state: 'Telangana', latitude: 17.385, longitude: 78.4867 },
  { city: 'Pune', state: 'Maharashtra', latitude: 18.5204, longitude: 73.8567 },
  { city: 'Chennai', state: 'Tamil Nadu', latitude: 13.0827, longitude: 80.2707 },
  { city: 'Kolkata', state: 'West Bengal', latitude: 22.5726, longitude: 88.3639 },
];

export function getCityCoordinates(cityName: string): { latitude: number; longitude: number } {
  const match = INDIAN_CITY_CENTERS.find(
    (c) => c.city.toLowerCase() === cityName.trim().toLowerCase()
  );
  if (match) return { latitude: match.latitude, longitude: match.longitude };
  return { latitude: 19.076, longitude: 72.8777 };
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.max(100, Math.round(km * 1000))} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(km)} km`;
}

export function findNearestCity(lat: number, lon: number): { city: string; distanceKm: number } {
  let closest = INDIAN_CITY_CENTERS[0];
  let bestDist = Infinity;
  for (const item of INDIAN_CITY_CENTERS) {
    const d = haversineDistanceKm(lat, lon, item.latitude, item.longitude);
    if (d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }
  return { city: closest.city, distanceKm: bestDist };
}
