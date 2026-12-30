import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../domain/entities/place";
import type { SavedDestination } from "../domain/entities/saved-destination";
import type { TripStore } from "../domain/ports/trip-store";
import { ok } from "@/shared/domain/result";

export interface Destinations {
  save(place: Place): Promise<Result<void, AppError>>;
  list(): Promise<Result<SavedDestination[], AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
}

/** Destinations enregistrées (backlog H-9), stockées localement. */
export function createDestinations(store: TripStore): Destinations {
  return {
    async save(place) {
      return store.saveDestination({ id: place.id, name: place.name, address: place.address, position: place.position });
    },
    async list() {
      const listed = await store.listDestinations();
      if (!listed.ok) return listed;
      return ok([...listed.value].sort((a, b) => a.name.localeCompare(b.name)));
    },
    async remove(id) {
      return store.deleteDestination(id);
    },
  };
}
