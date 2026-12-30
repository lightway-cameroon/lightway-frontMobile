import type { GeoPoint } from "./geo";

/** Un tronçon orienté entre deux nœuds du réseau. */
export interface RoadEdge {
  readonly to: string;
  readonly roadName: string;
  readonly speedKmh: number;
  readonly lengthM: number;
}

/** Réseau routier : nœuds (carrefours) et tronçons sortants de chaque nœud. */
export interface RoadNetwork {
  readonly nodes: Readonly<Record<string, GeoPoint>>;
  readonly edges: Readonly<Record<string, readonly RoadEdge[]>>;
}
