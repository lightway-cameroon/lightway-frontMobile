import type { GeoPoint } from "../entities/geo";
import type { Place } from "../entities/place";
import type { RoadNetwork } from "../entities/road-network";
import type { Route, RouteStep } from "../entities/route";
import { bearingDeg, distanceM, normalizeAngle } from "./geo";
import { nearestNodeId, shortestPath } from "./routing";

/** En dessous de cet écart de cap, on considère que la route continue tout droit. */
const TURN_THRESHOLD_DEG = 25;
/** Vitesse supposée pour rejoindre le réseau depuis la position et la destination. */
const ACCESS_SPEED_KMH = 20;

/**
 * Calcule l'itinéraire entre une position et un lieu : polyligne complète
 * (position, carrefours, destination), durée estimée et manœuvres.
 */
export function planRoute(network: RoadNetwork, origin: GeoPoint, destination: Place): Route | null {
  const startId = nearestNodeId(network, origin);
  const endId = nearestNodeId(network, destination.position);
  const path = shortestPath(network, startId, endId);
  if (path === null) return null;

  const points: GeoPoint[] = [origin, ...path.map((id) => network.nodes[id]), destination.position];

  const cumulativeM: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    cumulativeM.push(cumulativeM[i - 1] + distanceM(points[i - 1], points[i]));
  }
  const lengthM = cumulativeM[cumulativeM.length - 1];

  // Tronçons réellement empruntés entre les carrefours.
  const edges = [];
  for (let i = 0; i < path.length - 1; i++) {
    const edge = (network.edges[path[i]] ?? []).find((e) => e.to === path[i + 1]);
    if (edge) edges.push(edge);
  }

  let durationS = 0;
  durationS += distanceM(origin, network.nodes[startId]) / (ACCESS_SPEED_KMH / 3.6);
  for (const edge of edges) durationS += edge.lengthM / (edge.speedKmh / 3.6);
  durationS += distanceM(network.nodes[endId], destination.position) / (ACCESS_SPEED_KMH / 3.6);

  const steps: RouteStep[] = [
    {
      kind: "DEPART",
      roadName: edges[0]?.roadName ?? "",
      pointIndex: 0,
      distanceFromStartM: 0,
    },
  ];

  // Un changement de cap au-delà du seuil est une manœuvre ; sinon la route continue.
  for (let k = 1; k <= path.length - 2; k++) {
    const prev = network.nodes[path[k - 1]];
    const current = network.nodes[path[k]];
    const next = network.nodes[path[k + 1]];
    const delta = normalizeAngle(bearingDeg(current, next) - bearingDeg(prev, current));
    if (Math.abs(delta) < TURN_THRESHOLD_DEG) continue;
    steps.push({
      kind: delta > 0 ? "RIGHT" : "LEFT",
      roadName: edges[k]?.roadName ?? "",
      pointIndex: k + 1,
      distanceFromStartM: cumulativeM[k + 1],
    });
  }

  steps.push({
    kind: "ARRIVE",
    roadName: destination.name,
    pointIndex: points.length - 1,
    distanceFromStartM: lengthM,
  });

  return { destination, points, cumulativeM, lengthM, durationS, steps };
}
