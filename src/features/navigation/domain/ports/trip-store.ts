import type { AppError, Result } from "@/shared/domain/result";
import type { StoredTrip, TripPoint } from "../entities/trip";

/** Stockage local (SQLite sur le téléphone) des trajets en attente d'envoi et de leurs points. */
export interface TripStore {
  saveTrip(trip: StoredTrip): Promise<Result<void, AppError>>;
  updateTrip(id: string, patch: Partial<StoredTrip>): Promise<Result<void, AppError>>;
  getTrip(id: string): Promise<Result<StoredTrip | null, AppError>>;
  listTrips(): Promise<Result<StoredTrip[], AppError>>;
  deleteTrip(id: string): Promise<Result<void, AppError>>;
  appendPoint(tripId: string, point: TripPoint): Promise<Result<void, AppError>>;
  listPoints(tripId: string): Promise<Result<TripPoint[], AppError>>;
}
