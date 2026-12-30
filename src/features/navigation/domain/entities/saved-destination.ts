import type { GeoPoint } from "./geo";

/** Destination enregistrée par le conducteur (backlog H-9). */
export interface SavedDestination {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly position: GeoPoint;
}
