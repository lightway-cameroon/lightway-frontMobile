import type { AppError } from "@/shared/domain/result";
import type { StoredTrip, TripPoint } from "../domain/entities/trip";
import type { TripStore } from "../domain/ports/trip-store";
import type { TripsApi } from "../domain/ports/trips-api";

/** Taille maximale d'un lot de points (backlog H-3b). */
export const BATCH_SIZE = 200;
const BASE_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 60 * 60 * 1000;

export interface TripSync {
  /** Envoie tous les trajets en attente dont le délai de reprise est échu. */
  syncPending(now?: number): Promise<void>;
  syncTrip(id: string): Promise<void>;
}

/** Délai avant la prochaine tentative : croissant à chaque échec, plafonné. */
export function backoffMs(attempts: number): number {
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1));
}

/**
 * Envoi différé et idempotent : création du trajet (clientTripId), lots de points
 * après le dernier seq accepté, fin du trajet, puis évaluation. En cas d'échec, le
 * trajet repasse en A_ENVOYER et sera réessayé avec un délai croissant.
 */
export function createTripSync(store: TripStore, api: TripsApi, clock: () => number = Date.now, scoring = true): TripSync {
  const fail = async (trip: StoredTrip, error: AppError) => {
    const attempts = trip.attempts + 1;
    await store.updateTrip(trip.id, {
      status: "A_ENVOYER",
      attempts,
      nextAttemptAt: clock() + backoffMs(attempts),
      lastError: error.code,
    });
  };

  const syncTrip = async (id: string): Promise<void> => {
    const loaded = await store.getTrip(id);
    if (!loaded.ok || loaded.value === null) return;
    let trip = loaded.value;
    if (trip.status !== "A_ENVOYER" && trip.status !== "ENVOI") return;
    await store.updateTrip(trip.id, { status: "ENVOI" });

    // 1. Création du trajet côté serveur (idempotente par clientTripId).
    let serverId = trip.serverTripId;
    if (serverId === null) {
      const created = await api.createTrip({ clientTripId: trip.id, startedAt: trip.startedAt });
      if (!created.ok) return fail(trip, created.error);
      serverId = created.value.tripId;
      await store.updateTrip(trip.id, { serverTripId: serverId });
    }

    // 2. Points non encore acceptés, par lots de 200 au maximum.
    const points = await store.listPoints(trip.id);
    if (!points.ok) return fail(trip, points.error);
    const pending = points.value.filter((p: TripPoint) => p.seq > trip.sentUpToSeq);
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = pending.slice(i, i + BATCH_SIZE);
      const sent = await api.sendPoints(serverId, batch);
      if (!sent.ok) return fail(trip, sent.error);
      trip = { ...trip, sentUpToSeq: batch[batch.length - 1].seq };
      await store.updateTrip(trip.id, { sentUpToSeq: trip.sentUpToSeq });
    }

    // 3. Fin du trajet, puis évaluation.
    if (trip.endedAt !== null) {
      const ended = await api.endTrip(serverId, trip.endedAt);
      if (!ended.ok) return fail(trip, ended.error);
      if (!scoring) {
        await store.updateTrip(trip.id, { status: "SYNCHRONISE", lastError: null, attempts: 0 });
        return;
      }
      const evaluated = await api.getEvaluation(serverId);
      if (!evaluated.ok) return fail(trip, evaluated.error);
      await store.updateTrip(trip.id, {
        status: "SYNCHRONISE",
        score: evaluated.value.score,
        evaluation: evaluated.value.evaluation,
        excessCount: evaluated.value.excessCount,
        facts: evaluated.value.facts,
        lastError: null,
        attempts: 0,
      });
    }
  };

  return {
    async syncTrip(id) {
      await syncTrip(id);
    },

    async syncPending(now = clock()) {
      const listed = await store.listTrips();
      if (!listed.ok) return;
      for (const trip of listed.value) {
        if ((trip.status === "A_ENVOYER" || trip.status === "ENVOI") && trip.nextAttemptAt <= now) {
          await syncTrip(trip.id);
        }
      }
    },
  };
}
