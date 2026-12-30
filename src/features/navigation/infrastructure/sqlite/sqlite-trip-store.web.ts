import type { TripStore } from "../../domain/ports/trip-store";
import { createMemoryTripStore } from "../memory/memory-trip-store";

/**
 * Web : SQLite n'est pas configuré pour le navigateur (WebAssembly). Les trajets sont
 * conservés en mémoire, donc perdus au rechargement de la page. Le téléphone utilise SQLite.
 */
export async function createSqliteTripStore(): Promise<TripStore> {
  return createMemoryTripStore();
}
