import { ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { SavedDestination } from "../../domain/entities/saved-destination";
import type { LocalCache, OutboxOp, PlaceVisit } from "../../domain/ports/local-cache";

const done = () => ok(undefined) as Result<void, AppError>;

/** Base locale en mémoire : pour le web et les tests. */
export function createMemoryLocalCache(): LocalCache {
  const destinations = new Map<string, SavedDestination>();
  const visits = new Map<string, PlaceVisit>();
  const outbox = new Map<string, OutboxOp>();
  const meta = new Map<string, string>();

  return {
    async listDestinations() {
      return ok([...destinations.values()]) as Result<SavedDestination[], AppError>;
    },
    async replaceDestinations(items) {
      destinations.clear();
      items.forEach((d) => destinations.set(d.id, d));
      return done();
    },
    async upsertDestination(item) {
      destinations.set(item.id, item);
      return done();
    },
    async deleteDestination(id) {
      destinations.delete(id);
      return done();
    },
    async recordVisit(place, at) {
      const previous = visits.get(place.id);
      visits.set(place.id, { place, visits: (previous?.visits ?? 0) + 1, lastUsedAt: at });
      return done();
    },
    async listVisits(limit) {
      const list = [...visits.values()].sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt));
      return ok(list.slice(0, limit)) as Result<PlaceVisit[], AppError>;
    },
    async enqueue(op) {
      outbox.set(op.id, op);
      return done();
    },
    async listOutbox() {
      return ok([...outbox.values()]) as Result<OutboxOp[], AppError>;
    },
    async dequeue(id) {
      outbox.delete(id);
      return done();
    },
    async getMeta(key) {
      return ok(meta.get(key) ?? null) as Result<string | null, AppError>;
    },
    async setMeta(key, value) {
      meta.set(key, value);
      return done();
    },
  };
}
