import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../entities/place";

export interface PlaceCatalog {
  search(query: string): Promise<Result<Place[], AppError>>;
}
