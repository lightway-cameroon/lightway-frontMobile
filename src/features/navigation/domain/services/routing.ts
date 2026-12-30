import type { GeoPoint } from "../entities/geo";
import type { RoadNetwork } from "../entities/road-network";
import { distanceM } from "./geo";

/** Carrefour du réseau le plus proche d'un point. */
export function nearestNodeId(network: RoadNetwork, point: GeoPoint): string {
  let bestId = "";
  let bestDistance = Infinity;
  for (const [id, node] of Object.entries(network.nodes)) {
    const d = distanceM(point, node);
    if (d < bestDistance) {
      bestDistance = d;
      bestId = id;
    }
  }
  return bestId;
}

/**
 * Plus court chemin en temps (Dijkstra). Renvoie la suite des nœuds, ou null
 * si la destination n'est pas atteignable.
 */
export function shortestPath(network: RoadNetwork, fromId: string, toId: string): string[] | null {
  const cost: Record<string, number> = {};
  const previous: Record<string, string> = {};
  const open = new Set<string>(Object.keys(network.nodes));
  for (const id of open) cost[id] = Infinity;
  if (!(fromId in cost) || !(toId in cost)) return null;
  cost[fromId] = 0;

  while (open.size > 0) {
    let current: string | undefined;
    for (const id of open) {
      if (current === undefined || cost[id] < cost[current]) current = id;
    }
    if (current === undefined || cost[current] === Infinity) break;
    open.delete(current);
    if (current === toId) break;

    for (const edge of network.edges[current] ?? []) {
      if (!open.has(edge.to)) continue;
      const travelTime = edge.lengthM / (edge.speedKmh / 3.6);
      const candidate = cost[current] + travelTime;
      if (candidate < cost[edge.to]) {
        cost[edge.to] = candidate;
        previous[edge.to] = current;
      }
    }
  }

  if (cost[toId] === Infinity) return null;
  const path = [toId];
  let node = toId;
  while (node !== fromId) {
    const prev = previous[node];
    if (prev === undefined) return null;
    path.unshift(prev);
    node = prev;
  }
  return path;
}
