import * as SQLite from "expo-sqlite";
import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { SavedDestination } from "../../domain/entities/saved-destination";
import type { StoredTrip, TripPoint } from "../../domain/entities/trip";
import type { TripStore } from "../../domain/ports/trip-store";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY NOT NULL, started_at TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS trip_points (trip_id TEXT NOT NULL, seq INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (trip_id, seq));
  CREATE TABLE IF NOT EXISTS destinations (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);
`;

const failure = (): AppError => ({ code: "UNKNOWN" });

/**
 * Stockage SQLite sur le téléphone. Chaque trajet, point et destination est un document
 * JSON ; la clé (trip_id, seq) empêche d'écrire deux fois le même point.
 */
export async function createSqliteTripStore(): Promise<TripStore> {
  const db = await SQLite.openDatabaseAsync("lightway.db");
  await db.execAsync(SCHEMA);

  const run = async (sql: string, params: (string | number | null)[]): Promise<Result<void, AppError>> => {
    try {
      await db.runAsync(sql, params);
      return ok(undefined);
    } catch {
      return err(failure());
    }
  };

  const all = async <T>(sql: string, params: (string | number | null)[] = []): Promise<Result<T[], AppError>> => {
    try {
      const rows = await db.getAllAsync<{ data: string }>(sql, params);
      return ok(rows.map((r) => JSON.parse(r.data) as T));
    } catch {
      return err(failure());
    }
  };

  const store: TripStore = {
    async saveTrip(trip) {
      return run("INSERT OR REPLACE INTO trips (id, started_at, data) VALUES (?, ?, ?)", [trip.id, trip.startedAt, JSON.stringify(trip)]);
    },
    async updateTrip(id, patch) {
      const current = await store.getTrip(id);
      if (!current.ok || current.value === null) return ok(undefined);
      return store.saveTrip({ ...current.value, ...patch });
    },
    async getTrip(id) {
      const rows = await all<StoredTrip>("SELECT data FROM trips WHERE id = ?", [id]);
      if (!rows.ok) return rows;
      return ok(rows.value[0] ?? null);
    },
    async listTrips() {
      return all<StoredTrip>("SELECT data FROM trips ORDER BY started_at DESC");
    },
    async deleteTrip(id) {
      const removed = await run("DELETE FROM trips WHERE id = ?", [id]);
      if (!removed.ok) return removed;
      return run("DELETE FROM trip_points WHERE trip_id = ?", [id]);
    },
    async appendPoint(tripId, point: TripPoint) {
      return run("INSERT OR IGNORE INTO trip_points (trip_id, seq, data) VALUES (?, ?, ?)", [tripId, point.seq, JSON.stringify(point)]);
    },
    async listPoints(tripId) {
      return all<TripPoint>("SELECT data FROM trip_points WHERE trip_id = ? ORDER BY seq ASC", [tripId]);
    },
    async saveDestination(destination: SavedDestination) {
      return run("INSERT OR REPLACE INTO destinations (id, data) VALUES (?, ?)", [destination.id, JSON.stringify(destination)]);
    },
    async listDestinations() {
      return all<SavedDestination>("SELECT data FROM destinations");
    },
    async deleteDestination(id) {
      return run("DELETE FROM destinations WHERE id = ?", [id]);
    },
  };
  return store;
}
