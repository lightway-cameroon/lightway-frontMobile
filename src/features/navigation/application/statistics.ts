import type { AppError, Result } from "@/shared/domain/result";
import { ok } from "@/shared/domain/result";
import type { StoredTrip } from "../domain/entities/trip";
import type { TripStore } from "../domain/ports/trip-store";

export interface DrivingStatistics {
  readonly tripCount: number;
  readonly totalDistanceM: number;
  /** Score moyen des trajets évalués par le serveur, ou null. */
  readonly averageScore: number | null;
  readonly evaluatedCount: number;
  readonly totalExcesses: number;
  /** Trajets pas encore évalués (envoi en cours, hors connexion, ou évaluation en attente). */
  readonly pendingEvaluationCount: number;
}

/**
 * Statistiques calculées sur la base locale, donc disponibles hors connexion.
 * Les scores sont ceux du serveur : seule l'agrégation est faite sur le téléphone.
 */
export function computeStatistics(trips: readonly StoredTrip[]): DrivingStatistics {
  const counted = trips.filter((t) => t.status !== "ANNULE");
  const evaluated = counted.filter((t) => t.score !== null);
  const scores = evaluated.map((t) => t.score as number);
  return {
    tripCount: counted.length,
    totalDistanceM: counted.reduce((sum, t) => sum + t.distanceM, 0),
    averageScore: scores.length === 0 ? null : Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    evaluatedCount: evaluated.length,
    totalExcesses: evaluated.reduce((sum, t) => sum + t.excessCount, 0),
    pendingEvaluationCount: counted.filter((t) => t.score === null).length,
  };
}

export function createStatistics(store: TripStore) {
  return {
    async get(): Promise<Result<DrivingStatistics, AppError>> {
      const trips = await store.listTrips();
      if (!trips.ok) return trips;
      return ok(computeStatistics(trips.value));
    },
  };
}
