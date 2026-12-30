import type { GeoPoint } from "../entities/geo";
import type { RoadNetwork } from "../entities/road-network";
import { distanceM, projectOnPolyline } from "./geo";

/** Au-delà de cette distance d'un tronçon, la limite est inconnue. */
const MAX_DISTANCE_TO_ROAD_M = 40;

/**
 * Limite de vitesse du tronçon le plus proche du point, en km/h.
 * Renvoie null si aucun tronçon n'est assez proche : on n'invente pas de limite.
 */
export function speedLimitAt(network: RoadNetwork, point: GeoPoint): number | null {
  let bestLimit: number | null = null;
  let bestDistance = MAX_DISTANCE_TO_ROAD_M;
  for (const [from, edges] of Object.entries(network.edges)) {
    const a = network.nodes[from];
    for (const edge of edges) {
      const b = network.nodes[edge.to];
      const length = distanceM(a, b);
      const projection = projectOnPolyline(point, [a, b], [0, length]);
      if (projection.distanceFromPointM < bestDistance) {
        bestDistance = projection.distanceFromPointM;
        bestLimit = edge.speedKmh;
      }
    }
  }
  return bestLimit;
}
