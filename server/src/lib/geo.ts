export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Default geofence radius around the field (or farm) reference point. */
export const GEOFENCE_RADIUS_M = 500;

export interface GeofenceResult {
  ok: boolean;
  distanceM: number | null;
  message?: string;
}

export function checkGeofence(
  point: { lat: number; lng: number },
  reference: { lat: number; lng: number } | null,
  radiusM = GEOFENCE_RADIUS_M,
): GeofenceResult {
  if (!reference || reference.lat == null || reference.lng == null) {
    // No reference coordinates configured — accept and record.
    return { ok: true, distanceM: null };
  }
  const distanceM = Math.round(haversineMeters(point.lat, point.lng, reference.lat, reference.lng));
  if (distanceM > radiusM) {
    return {
      ok: false,
      distanceM,
      message: `You are ${distanceM}m from the farm (limit ${radiusM}m). Move closer and try again.`,
    };
  }
  return { ok: true, distanceM };
}
