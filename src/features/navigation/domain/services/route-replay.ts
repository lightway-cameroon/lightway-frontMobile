import type { GeoPoint } from "../entities/geo";

/** Point situé à `distanceM` mètres du départ d'une polyligne (borné aux extrémités). */
export function pointAtDistance(
  points: readonly GeoPoint[],
  cumulativeM: readonly number[],
  distanceM: number,
): GeoPoint {
  const total = cumulativeM[cumulativeM.length - 1] ?? 0;
  const d = Math.min(Math.max(distanceM, 0), total);
  for (let i = 0; i < points.length - 1; i++) {
    if (d <= cumulativeM[i + 1]) {
      const segment = cumulativeM[i + 1] - cumulativeM[i];
      const t = segment === 0 ? 0 : (d - cumulativeM[i]) / segment;
      const a = points[i];
      const b = points[i + 1];
      return {
        latitude: a.latitude + t * (b.latitude - a.latitude),
        longitude: a.longitude + t * (b.longitude - a.longitude),
      };
    }
  }
  return points[points.length - 1];
}
