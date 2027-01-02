import type { LocalCache } from "../domain/ports/local-cache";
import type { TripStore } from "../domain/ports/trip-store";
import type { TripsApi } from "../domain/ports/trips-api";
import type { ChangeNotifier } from "./change-notifier";
import type { Destinations } from "./destinations";
import { fromServerStatus, fromServerTrip } from "./trip-history";
import type { TripSync } from "./trip-sync";

export interface SyncCoordinator {
  /**
   * Synchronisation incrémentale : envoie ce qui est en attente, puis ne récupère du serveur
   * que ce qui a changé (statut, nouveaux trajets, scores manquants). Prévient ensuite les écrans.
   */
  syncAll(): Promise<void>;
}

interface CoordinatorDeps {
  readonly store: TripStore;
  readonly api: TripsApi;
  readonly cache: LocalCache;
  readonly trips: TripSync;
  readonly destinations: Destinations;
  readonly changes: ChangeNotifier;
  readonly clock: () => number;
  readonly scoring: boolean;
}

const PENDING: ReadonlySet<string> = new Set(["A_ENVOYER", "ENVOI", "EN_COURS"]);

export function createSyncCoordinator(deps: CoordinatorDeps): SyncCoordinator {
  const { store, api, cache, trips, destinations, changes, clock, scoring } = deps;

  return {
    async syncAll() {
      await destinations.sync();
      await trips.syncPending(clock());

      const evaluate = async (localId: string, serverTripId: string) => {
        if (!scoring) return;
        const evaluation = await api.getEvaluation(serverTripId);
        if (!evaluation.ok) return;
        await store.updateTrip(localId, {
          score: evaluation.value.score,
          evaluation: evaluation.value.evaluation,
          excessCount: evaluation.value.excessCount,
          facts: evaluation.value.facts,
        });
      };

      const remote = await api.myTrips();
      if (remote.ok) {
        const locals = await store.listTrips();
        const known = locals.ok ? locals.value : [];
        for (const server of remote.value) {
          const local = known.find((t) => t.id === server.clientTripId || t.serverTripId === server.tripId);
          if (!local) {
            // Nouveau trajet sur le serveur : ajouté à la base locale.
            await store.saveTrip(fromServerTrip(server));
            if (server.status === "TERMINE") await evaluate(server.tripId, server.tripId);
            continue;
          }
          if (PENDING.has(local.status) && local.status !== "EN_COURS") continue;
          const status = fromServerStatus(server.status);
          if (local.status !== status || local.serverTripId !== server.tripId) {
            await store.updateTrip(local.id, { status, serverTripId: server.tripId });
          }
          // Évaluation : seulement pour les trajets terminés dont le score manque encore.
          if (server.status === "TERMINE" && local.score === null) {
            await evaluate(local.id, server.tripId);
          }
        }
      }

      await cache.setMeta("lastSyncAt", new Date(clock()).toISOString());
      changes.emit();
    },
  };
}
