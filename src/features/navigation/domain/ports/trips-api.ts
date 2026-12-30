import type { AppError, Result } from "@/shared/domain/result";
import type { TripFact, TripPoint } from "../entities/trip";

/** Réponse du service à la création d'un trajet. Idempotente par clientTripId. */
export interface CreatedTrip {
  readonly tripId: string;
}

/** Résultat d'un envoi de points : acceptés, doublons ignorés, refusés. */
export interface PointsResult {
  readonly accepted: number;
  readonly duplicates: number;
  readonly rejectedSeqs: readonly number[];
}

/** Évaluation renvoyée par le service après la fin du trajet. */
export interface TripEvaluation {
  readonly score: number | null;
  readonly evaluation: "EVALUE" | "INCOMPLET" | "NON_EVALUABLE";
  readonly excessCount: number;
  readonly facts: readonly TripFact[];
}

/** Opérations du service navigation utilisées par le lot mobile (backlog, section 4.3). */
export interface TripsApi {
  createTrip(input: { clientTripId: string; startedAt: string }): Promise<Result<CreatedTrip, AppError>>;
  sendPoints(tripId: string, points: readonly TripPoint[]): Promise<Result<PointsResult, AppError>>;
  endTrip(tripId: string, endedAt: string): Promise<Result<{ status: string }, AppError>>;
  getEvaluation(tripId: string): Promise<Result<TripEvaluation, AppError>>;
}
