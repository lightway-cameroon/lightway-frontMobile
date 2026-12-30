import { ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { SavedDestination } from "../../domain/entities/saved-destination";
import type { StoredTrip, TripPoint } from "../../domain/entities/trip";
import type { TripStore } from "../../domain/ports/trip-store";

/** Stockage en mémoire : pour les tests et le développement, sans persistance. */
export function createMemoryTripStore(): TripStore {
  const trips = new Map<string, StoredTrip>();
  const points = new Map<string, Map<number, TripPoint>>();
  const destinations = new Map<string, SavedDestination>();

  return {
    async saveTrip(trip) {
      trips.set(trip.id, trip);
      return ok(undefined) as Result<void, AppError>;
    },
    async updateTrip(id, patch) {
      const current = trips.get(id);
      if (current) trips.set(id, { ...current, ...patch });
      return ok(undefined) as Result<void, AppError>;
    },
    async getTrip(id) {
      return ok(trips.get(id) ?? null) as Result<StoredTrip | null, AppError>;
    },
    async listTrips() {
      return ok([...trips.values()]) as Result<StoredTrip[], AppError>;
    },
    async deleteTrip(id) {
      trips.delete(id);
      points.delete(id);
      return ok(undefined) as Result<void, AppError>;
    },
    async appendPoint(tripId, point) {
      const byTrip = points.get(tripId) ?? new Map<number, TripPoint>();
      if (!byTrip.has(point.seq)) byTrip.set(point.seq, point);
      points.set(tripId, byTrip);
      return ok(undefined) as Result<void, AppError>;
    },
    async listPoints(tripId) {
      const byTrip = points.get(tripId);
      const list = byTrip ? [...byTrip.values()].sort((a, b) => a.seq - b.seq) : [];
      return ok(list) as Result<TripPoint[], AppError>;
    },
    async saveDestination(destination) {
      destinations.set(destination.id, destination);
      return ok(undefined) as Result<void, AppError>;
    },
    async listDestinations() {
      return ok([...destinations.values()]) as Result<SavedDestination[], AppError>;
    },
    async deleteDestination(id) {
      destinations.delete(id);
      return ok(undefined) as Result<void, AppError>;
    },
  };
}
