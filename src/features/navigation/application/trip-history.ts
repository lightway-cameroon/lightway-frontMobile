import type { AppError, Result } from "@/shared/domain/result";
import { ok, err } from "@/shared/domain/result";
import type { StoredTrip, TripPoint } from "../domain/entities/trip";
import type { TripStore } from "../domain/ports/trip-store";
import type { TripsApi } from "../domain/ports/trips-api";

export interface TripDetail {
  readonly trip: StoredTrip;
  readonly points: readonly TripPoint[];
}

export interface TripHistory {
  list(): Promise<Result<StoredTrip[], AppError>>;
  detail(id: string): Promise<Result<TripDetail | null, AppError>>;
  /** Supprime le trajet du téléphone. Un trajet non synchronisé est perdu : l'appelant doit confirmer. */
  remove(id: string): Promise<Result<void, AppError>>;
  /** Télécharge les faits (excès, changements de limite) d'un trajet synchronisé. */
  downloadFacts(id: string): Promise<Result<void, AppError>>;
  /** Moyenne des scores évalués, ou null s'il n'y en a pas. */
  averageScore(trips: readonly StoredTrip[]): number | null;
}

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
      const points = await store.listPoints(id);
      if (!points.ok) return points;
      return ok({ trip: trip.value, points: points.value });
    },

    async remove(id) {
      return store.deleteTrip(id);
    },

    async downloadFacts(id) {
      const trip = await store.getTrip(id);
      if (!trip.ok || trip.value === null) return err({ code: "NOT_FOUND" });
      if (trip.value.serverTripId === null) return err({ code: "NOT_FOUND" });
      const evaluation = await api.getEvaluation(trip.value.serverTripId);
      if (!evaluation.ok) return evaluation;
      return store.updateTrip(id, { facts: evaluation.value.facts });
    },

    averageScore(trips) {
      const scored = trips.filter((t) => t.score !== null).map((t) => t.score as number);
      if (scored.length === 0) return null;
      return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
    },
  };
}
