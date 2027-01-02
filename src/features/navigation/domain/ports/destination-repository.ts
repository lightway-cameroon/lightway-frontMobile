import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../entities/place";
import type { SavedDestination } from "../entities/saved-destination";

/** Destinations enregistrées, conservées par le serveur (GraphQL). */
export interface DestinationRepository {
  list(): Promise<Result<SavedDestination[], AppError>>;
  save(place: Place): Promise<Result<SavedDestination, AppError>>;
  remove(destinationId: string): Promise<Result<void, AppError>>;
}
