/** Provenance d'une limite de vitesse (backlog, section 2.3). */
export type Provenance = "ADMIN" | "OSM" | "DEFAULT" | "UNKNOWN";

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

/** Un tronçon du tracé, avec sa limite et sa provenance. */
export interface SpeedSegment {
  readonly id: string;
  readonly points: readonly GeoPoint[];
  readonly provenance: Provenance;
  readonly speedLimitKmh: number | null;
}

/** Ce qu'il faut afficher sur la carte. */
export interface MapScene {
  readonly center: GeoPoint;
  readonly zoom: number;
  readonly position: GeoPoint;
  readonly segments: readonly SpeedSegment[];
  /** Vrai tant que les données ne viennent pas du service navigation. */
  readonly isSimulated: boolean;
}
