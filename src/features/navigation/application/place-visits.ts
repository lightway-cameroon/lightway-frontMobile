import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../domain/entities/place";
import type { LocalCache, PlaceVisit } from "../domain/ports/local-cache";

export interface PlaceVisits {
  /** Enregistre un lieu choisi comme destination. */
  record(place: Place): Promise<Result<void, AppError>>;
  /** Lieux récemment choisis, les plus utilisés et les plus récents d'abord. */
  recent(limit: number): Promise<Result<PlaceVisit[], AppError>>;
}

export function createPlaceVisits(cache: LocalCache, clock: () => number = Date.now): PlaceVisits {
  return {
    record: (place) => cache.recordVisit(place, new Date(clock()).toISOString()),
    recent: (limit) => cache.listVisits(limit),
  };
}
