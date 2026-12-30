import type { Place } from '../types';

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestPlace(
  lat: number,
  lng: number,
  places: Place[]
): { place: Place; distanceKm: number } | null {
  if (places.length === 0) return null;
  let best = places[0];
  let bestDist = haversineDistanceKm(lat, lng, best.lat, best.lng);

  for (let i = 1; i < places.length; i += 1) {
    const candidate = places[i];
    const dist = haversineDistanceKm(lat, lng, candidate.lat, candidate.lng);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return { place: best, distanceKm: Math.round(bestDist * 10) / 10 };
}
