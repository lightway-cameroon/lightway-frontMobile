import type { GeoPoint } from "./geo";

/** États d'un trajet sur le téléphone (backlog mobile, section 2.5). */
export type TripStatus = "EN_COURS" | "A_ENVOYER" | "ENVOI" | "SYNCHRONISE" | "ANNULE";

/** Évaluation du trajet après synchronisation (backlog H-8). */
export type Evaluation = "EVALUE" | "INCOMPLET" | "NON_EVALUABLE";

/** Point enregistré pendant le trajet, numéroté par seq. */
export interface TripPoint {
  readonly seq: number;
  readonly recordedAt: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly speedKmh: number;
  readonly accuracyM: number | null;
  readonly headingDeg: number | null;
}

/** Fait remonté par le service : excès de vitesse ou changement de limite. */
export interface TripFact {
  readonly kind: "EXCESS" | "LIMIT_CHANGE";
  readonly position: GeoPoint;
  readonly label: string;
}

/** Trajet tel qu'il est conservé sur le téléphone. */
export interface StoredTrip {
  readonly id: string;
  readonly startedAt: string;
  readonly endedAt: string | null;
  readonly status: TripStatus;
  readonly destinationId: string | null;
  readonly destinationName: string;
  readonly destination: GeoPoint;
  readonly plannedLengthM: number;
  readonly distanceM: number;
  readonly serverTripId: string | null;
  /** Dernier seq accepté par le serveur : l'envoi reprend après ce point. */
  readonly sentUpToSeq: number;
  readonly score: number | null;
  readonly evaluation: Evaluation | null;
  readonly excessCount: number;
  readonly facts: readonly TripFact[] | null;
  readonly attempts: number;
  readonly nextAttemptAt: number;
  readonly lastError: string | null;
}
