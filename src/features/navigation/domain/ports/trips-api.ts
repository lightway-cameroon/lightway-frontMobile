import type { AppError, Result } from "@/shared/domain/result";
import type { TripFact, TripPoint } from "../entities/trip";

/** Trajet tel que le serveur le connaît (GraphQL `Trip`). */
export interface ServerTrip {
  readonly tripId: string;
  readonly clientTripId: string | null;
  readonly status: "EN_COURS" | "TERMINE" | "ANNULE" | "INTERROMPU";
  readonly startedAt: string;
  readonly endedAt: string | null;
  readonly pointCount: number;
  readonly distanceM: number;
  readonly durationS: number;
}

/** Évaluation calculée par le serveur. `score` est null tant qu'elle n'est pas disponible. */
export interface TripEvaluation {
  readonly score: number | null;
  readonly evaluation: "EVALUE" | null;
  readonly excessCount: number;
  readonly facts: readonly TripFact[];
}

export interface CreatedTrip {
  readonly tripId: string;
}

/** Résultat d'un envoi de points, tel que renvoyé par le serveur. */
export interface PointsResult {
  readonly accepted: number;
  readonly duplicates: number;
  readonly rejected: number;
}

/** Opérations du service navigation, via la gateway GraphQL. Le serveur fait le calcul du score. */
export interface TripsApi {
  /** Crée ou retrouve le trajet (idempotent par clientTripId). */
  createTrip(input: { clientTripId: string; startedAt: string }): Promise<Result<CreatedTrip, AppError>>;
  sendPoints(tripId: string, points: readonly TripPoint[]): Promise<Result<PointsResult, AppError>>;
  endTrip(tripId: string, endedAt: string): Promise<Result<{ status: string }, AppError>>;
  /** Détail d'un trajet : score moyen et faits calculés par le serveur. */
  getEvaluation(tripId: string): Promise<Result<TripEvaluation, AppError>>;
  myTrips(): Promise<Result<ServerTrip[], AppError>>;
  myPoints(tripId: string): Promise<Result<TripPoint[], AppError>>;
}
