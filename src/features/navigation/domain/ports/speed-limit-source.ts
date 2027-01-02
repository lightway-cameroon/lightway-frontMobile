import type { GeoPoint } from "../entities/geo";

/**
 * Limite de vitesse au point donné, calculée par le serveur (km/h), ou null si inconnue.
 * Ne lève jamais d'erreur : une limite inconnue ne doit jamais être inventée.
 */
export interface SpeedLimitSource {
  limitAt(point: GeoPoint, headingDeg: number | null): Promise<number | null>;
}
