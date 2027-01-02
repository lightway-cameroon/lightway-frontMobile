import type { AppError, Result } from "@/shared/domain/result";
import { ok } from "@/shared/domain/result";
import type { StoredTrip, TripPoint, TripStatus } from "../domain/entities/trip";
import type { ServerTrip, TripsApi } from "../domain/ports/trips-api";
import type { TripStore } from "../domain/ports/trip-store";

export interface TripDetail {
  readonly trip: StoredTrip;
  readonly points: readonly TripPoint[];
}

export interface TripHistory {
  /** Trajets lus dans la base locale : disponibles hors connexion. */
  list(): Promise<Result<StoredTrip[], AppError>>;
  detail(id: string): Promise<Result<TripDetail | null, AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
  /** Met à jour le score et les faits depuis le serveur, puis la base locale. */
  refreshEvaluation(id: string): Promise<Result<void, AppError>>;
  averageScore(trips: readonly StoredTrip[]): number | null;
}

/** Statut d'un trajet côté serveur, traduit en statut d'affichage. */
export const fromServerStatus = (status: ServerTrip["status"]): TripStatus => {
  if (status === "EN_COURS") return "EN_COURS";
  if (status === "ANNULE") return "ANNULE";
  return "SYNCHRONISE";
};

/** Trajet d'affichage construit à partir d'un trajet connu seulement du serveur. */
export const fromServerTrip = (trip: ServerTrip): StoredTrip => ({
  id: trip.tripId,
  startedAt: trip.startedAt,
  endedAt: trip.endedAt,
  status: fromServerStatus(trip.status),
  destinationId: null,
  destinationName: "Trajet",
  destination: { latitude: 0, longitude: 0 },
  plannedLengthM: trip.distanceM,
  distanceM: trip.distanceM,
  serverTripId: trip.tripId,
  sentUpToSeq: trip.pointCount,
  score: null,
  evaluation: null,
  excessCount: 0,
  facts: null,
  attempts: 0,
  nextAttemptAt: 0,
  lastError: null,
});

export function createTripHistory(store: TripStore, api: TripsApi): TripHistory {
  return {
    async list() {
      const trips = await store.listTrips();
      if (!trips.ok) return trips;
      return ok([...trips.value].sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
    },

    async detail(id) {
      const trip = await store.getTrip(id);
      if (!trip.ok) return trip;
      if (trip.value === null) return ok(null);
      const local = await store.listPoints(id);
      let points: TripPoint[] = local.ok ? local.value : [];
      // Trajet venu du serveur seulement : ses points sont demandés une fois au serveur.
      if (points.length === 0 && trip.value.serverTripId) {
        const remote = await api.myPoints(trip.value.serverTripId);
        if (remote.ok) points = remote.value;
      }
      return ok({ trip: trip.value, points });
    },

    async remove(id) {
      return store.deleteTrip(id);
    },

    async refreshEvaluation(id) {
      const trip = await store.getTrip(id);
      if (!trip.ok || trip.value === null || trip.value.serverTripId === null) return ok(undefined);
      const evaluation = await api.getEvaluation(trip.value.serverTripId);
      if (!evaluation.ok) return evaluation;
      return store.updateTrip(id, {
        score: evaluation.value.score,
        evaluation: evaluation.value.evaluation,
        excessCount: evaluation.value.excessCount,
        facts: evaluation.value.facts,
      });
    },

    averageScore(trips) {
      const scored = trips.filter((t) => t.score !== null).map((t) => t.score as number);
      if (scored.length === 0) return null;
      return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
    },
  };
}
