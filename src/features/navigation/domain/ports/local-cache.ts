import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../entities/place";
import type { SavedDestination } from "../entities/saved-destination";

/** Opération en attente d'envoi au serveur (faite hors connexion). */
export type OutboxOp =
  | { readonly id: string; readonly kind: "SAVE_DESTINATION"; readonly place: Place }
  | { readonly id: string; readonly kind: "DELETE_DESTINATION"; readonly destinationId: string };

/** Lieu choisi comme destination, avec le nombre de fois où il a été utilisé. */
export interface PlaceVisit {
  readonly place: Place;
  readonly visits: number;
  readonly lastUsedAt: string;
}

/**
 * Base locale de l'application : copie des destinations, lieux choisis, file d'attente
 * des opérations hors connexion, et métadonnées de synchronisation.
 */
export interface LocalCache {
  listDestinations(): Promise<Result<SavedDestination[], AppError>>;
  replaceDestinations(items: readonly SavedDestination[]): Promise<Result<void, AppError>>;
  upsertDestination(item: SavedDestination): Promise<Result<void, AppError>>;
  deleteDestination(id: string): Promise<Result<void, AppError>>;

  recordVisit(place: Place, at: string): Promise<Result<void, AppError>>;
  listVisits(limit: number): Promise<Result<PlaceVisit[], AppError>>;

  enqueue(op: OutboxOp): Promise<Result<void, AppError>>;
  listOutbox(): Promise<Result<OutboxOp[], AppError>>;
  dequeue(id: string): Promise<Result<void, AppError>>;

  getMeta(key: string): Promise<Result<string | null, AppError>>;
  setMeta(key: string, value: string): Promise<Result<void, AppError>>;
}
