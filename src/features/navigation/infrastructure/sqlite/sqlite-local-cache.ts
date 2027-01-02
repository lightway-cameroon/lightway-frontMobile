import * as SQLite from "expo-sqlite";
import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { SavedDestination } from "../../domain/entities/saved-destination";
import type { LocalCache, OutboxOp, PlaceVisit } from "../../domain/ports/local-cache";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS cache_destinations (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS cache_visits (place_id TEXT PRIMARY KEY NOT NULL, last_used TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS cache_outbox (id TEXT PRIMARY KEY NOT NULL, seq INTEGER NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS cache_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

/** Base locale SQLite : destinations, lieux choisis, file d'attente et métadonnées de synchronisation. */
export async function createSqliteLocalCache(): Promise<LocalCache> {
  const db = await SQLite.openDatabaseAsync("lightway.db");
  await db.execAsync(SCHEMA);

  const run = async (sql: string, params: (string | number | null)[] = []): Promise<Result<void, AppError>> => {
    try {
      await db.runAsync(sql, params);
      return ok(undefined);
    } catch {
      return err({ code: "UNKNOWN" });
    }
  };
  const all = async <T>(sql: string, params: (string | number | null)[] = []): Promise<Result<T[], AppError>> => {
    try {
      const rows = await db.getAllAsync<{ data: string }>(sql, params);
      return ok(rows.map((r) => JSON.parse(r.data) as T));
    } catch {
      return err({ code: "UNKNOWN" });
    }
  };

  return {
    listDestinations: () => all<SavedDestination>("SELECT data FROM cache_destinations"),
    async replaceDestinations(items) {
      const cleared = await run("DELETE FROM cache_destinations");
      if (!cleared.ok) return cleared;
      for (const item of items) {
        const saved = await run("INSERT OR REPLACE INTO cache_destinations (id, data) VALUES (?, ?)", [item.id, JSON.stringify(item)]);
        if (!saved.ok) return saved;
      }
      return ok(undefined);
    },
    upsertDestination: (item) => run("INSERT OR REPLACE INTO cache_destinations (id, data) VALUES (?, ?)", [item.id, JSON.stringify(item)]),
    deleteDestination: (id) => run("DELETE FROM cache_destinations WHERE id = ?", [id]),

    async recordVisit(place, at) {
      const rows = await all<PlaceVisit>("SELECT data FROM cache_visits WHERE place_id = ?", [place.id]);
      const count = rows.ok && rows.value.length > 0 ? rows.value[0].visits + 1 : 1;
      const visit: PlaceVisit = { place, visits: count, lastUsedAt: at };
      return run("INSERT OR REPLACE INTO cache_visits (place_id, last_used, data) VALUES (?, ?, ?)", [place.id, at, JSON.stringify(visit)]);
    },
    listVisits: (limit) => all<PlaceVisit>("SELECT data FROM cache_visits ORDER BY last_used DESC LIMIT ?", [limit]),

    enqueue: async (op) => {
      const seq = Date.now();
      return run("INSERT OR REPLACE INTO cache_outbox (id, seq, data) VALUES (?, ?, ?)", [op.id, seq, JSON.stringify(op)]);
    },
    listOutbox: () => all<OutboxOp>("SELECT data FROM cache_outbox ORDER BY seq ASC"),
    dequeue: (id) => run("DELETE FROM cache_outbox WHERE id = ?", [id]),

    async getMeta(key) {
      try {
        const rows = await db.getAllAsync<{ value: string }>("SELECT value FROM cache_meta WHERE key = ?", [key]);
        return ok(rows[0]?.value ?? null);
      } catch {
        return err({ code: "UNKNOWN" });
      }
    },
    setMeta: (key, value) => run("INSERT OR REPLACE INTO cache_meta (key, value) VALUES (?, ?)", [key, value]),
  };
}
