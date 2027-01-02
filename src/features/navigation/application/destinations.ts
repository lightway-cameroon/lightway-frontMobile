import type { AppError, Result } from "@/shared/domain/result";
import { ok } from "@/shared/domain/result";
import type { Place } from "../domain/entities/place";
import type { SavedDestination } from "../domain/entities/saved-destination";
import type { DestinationRepository } from "../domain/ports/destination-repository";
import type { LocalCache, OutboxOp } from "../domain/ports/local-cache";
import { newId } from "./ids";

export interface Destinations {
  /** Liste locale, disponible hors connexion. */
  list(): Promise<Result<SavedDestination[], AppError>>;
  /** Enregistre localement et met l'opération en file d'attente. */
  save(place: Place): Promise<Result<void, AppError>>;
  remove(id: string): Promise<Result<void, AppError>>;
  /** Envoie les opérations en attente, puis rafraîchit la copie locale depuis le serveur. */
  sync(): Promise<void>;
}

/**
 * Destinations hors connexion : l'écran lit toujours la base locale. Les ajouts et
 * suppressions sont appliqués localement, puis envoyés au serveur dès que possible.
 */
export function createDestinations(cache: LocalCache, remote: DestinationRepository): Destinations {
  const flushOutbox = async (): Promise<boolean> => {
    const pending = await cache.listOutbox();
    if (!pending.ok) return false;
    for (const op of pending.value) {
      const sent = await sendOp(op);
      if (!sent) return false;
      await cache.dequeue(op.id);
    }
    return true;
  };

  const sendOp = async (op: OutboxOp): Promise<boolean> => {
    if (op.kind === "SAVE_DESTINATION") {
      const saved = await remote.save(op.place);
      if (!saved.ok) return false;
      // Le serveur attribue son identifiant : on remplace l'entrée provisoire.
      await cache.deleteDestination(op.place.id);
      await cache.upsertDestination(saved.value);
      return true;
    }
    const removed = await remote.remove(op.destinationId);
    return removed.ok;
  };

  const refreshFromServer = async (): Promise<void> => {
    const pending = await cache.listOutbox();
    const pendingIds = new Set(
      pending.ok ? pending.value.map((op) => (op.kind === "SAVE_DESTINATION" ? op.place.id : op.destinationId)) : [],
    );
    const remoteList = await remote.list();
    if (!remoteList.ok) return;
    // Le serveur fait foi, sauf pour les modifications encore en attente d'envoi.
    const local = await cache.listDestinations();
    const localItems = local.ok ? local.value : [];
    for (const item of remoteList.value) {
      if (!pendingIds.has(item.id)) await cache.upsertDestination(item);
    }
    const remoteIds = new Set(remoteList.value.map((d) => d.id));
    for (const item of localItems) {
      if (!remoteIds.has(item.id) && !pendingIds.has(item.id)) await cache.deleteDestination(item.id);
    }
  };

  return {
    async list() {
      const listed = await cache.listDestinations();
      if (!listed.ok) return listed;
      return ok([...listed.value].sort((a, b) => a.name.localeCompare(b.name)));
    },

    async save(place) {
      const local: SavedDestination = { id: place.id, name: place.name, address: place.address, position: place.position };
      const written = await cache.upsertDestination(local);
      if (!written.ok) return written;
      return cache.enqueue({ id: newId("op"), kind: "SAVE_DESTINATION", place });
    },

    async remove(id) {
      const removed = await cache.deleteDestination(id);
      if (!removed.ok) return removed;
      return cache.enqueue({ id: newId("op"), kind: "DELETE_DESTINATION", destinationId: id });
    },

    async sync() {
      const flushed = await flushOutbox();
      if (flushed) await refreshFromServer();
    },
  };
}

