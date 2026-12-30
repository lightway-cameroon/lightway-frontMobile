import type { GeoPoint } from "./geo";
import type { Place } from "./place";

export type ManeuverKind = "DEPART" | "LEFT" | "RIGHT" | "ARRIVE";

/** Une manœuvre à effectuer le long de l'itinéraire. */
export interface RouteStep {
  readonly kind: ManeuverKind;
  readonly roadName: string;
  /** Index du point de l'itinéraire où la manœuvre a lieu. */
  readonly pointIndex: number;
  readonly distanceFromStartM: number;
}

/** Itinéraire calculé : polyligne, longueur, durée estimée et manœuvres. */
export interface Route {
  readonly destination: Place;
  readonly points: readonly GeoPoint[];
  /** Distance cumulée depuis le départ, au droit de chaque point. */
  readonly cumulativeM: readonly number[];
  readonly lengthM: number;
  readonly durationS: number;
  readonly steps: readonly RouteStep[];
}
