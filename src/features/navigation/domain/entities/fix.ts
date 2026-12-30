import type { GeoPoint } from "./geo";

/** Une mesure de position du téléphone, avec ses attributs (cap, précision, horodatage). */
export interface PositionFix {
  readonly point: GeoPoint;
  readonly headingDeg: number | null;
  readonly accuracyM: number | null;
  /** Instant de la mesure, en millisecondes depuis l'époque. */
  readonly timestamp: number;
}
