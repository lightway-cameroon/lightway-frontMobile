import type { GeoPoint } from "../entities/geo";

const EARTH_RADIUS_M = 6371000;
const toRad = (degrees: number) => (degrees * Math.PI) / 180;
const toDeg = (radians: number) => (radians * 180) / Math.PI;

/** Distance orthodromique entre deux points, en mètres (formule de Haversine). */
export function distanceM(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Cap de a vers b, en degrés depuis le nord, sens horaire. */
export function bearingDeg(a: GeoPoint, b: GeoPoint): number {
  const dLon = toRad(b.longitude - a.longitude);
  const y = Math.sin(dLon) * Math.cos(toRad(b.latitude));
  const x =
    Math.cos(toRad(a.latitude)) * Math.sin(toRad(b.latitude)) -
    Math.sin(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Ramène un écart d'angle dans l'intervalle [-180, 180[. Positif = virage à droite. */
export function normalizeAngle(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

export interface Projection {
  readonly point: GeoPoint;
  readonly distanceFromPointM: number;
  readonly distanceAlongM: number;
}

/**
 * Projette un point sur une polyligne. Renvoie le point le plus proche sur le tracé,
 * son écart au point réel et sa distance depuis le départ de la polyligne.
 */
export function projectOnPolyline(
  p: GeoPoint,
  points: readonly GeoPoint[],
  cumulativeM: readonly number[],
): Projection {
  let best: Projection = { point: points[0], distanceFromPointM: Infinity, distanceAlongM: 0 };
  const refLat = toRad(p.latitude);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    // Projection locale (équirectangulaire) : suffisante sur quelques kilomètres.
    const kx = Math.cos(refLat) * EARTH_RADIUS_M;
    const ax = toRad(a.longitude) * kx;
    const ay = toRad(a.latitude) * EARTH_RADIUS_M;
    const bx = toRad(b.longitude) * kx;
    const by = toRad(b.latitude) * EARTH_RADIUS_M;
    const px = toRad(p.longitude) * kx;
    const py = toRad(p.latitude) * EARTH_RADIUS_M;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len2));
    const candidate: GeoPoint = {
      latitude: a.latitude + t * (b.latitude - a.latitude),
      longitude: a.longitude + t * (b.longitude - a.longitude),
    };
    const offset = distanceM(p, candidate);
    if (offset < best.distanceFromPointM) {
      const segmentLength = cumulativeM[i + 1] - cumulativeM[i];
      best = {
        point: candidate,
        distanceFromPointM: offset,
        distanceAlongM: cumulativeM[i] + t * segmentLength,
      };
    }
  }
  return best;
}
