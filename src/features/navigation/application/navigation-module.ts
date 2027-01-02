import type { GeoPoint } from "../domain/entities/geo";
import type { Connectivity } from "../domain/ports/connectivity";
import type { DestinationRepository } from "../domain/ports/destination-repository";
import type { LocalCache } from "../domain/ports/local-cache";
import type { PlaceCatalog } from "../domain/ports/place-catalog";
import type { PositionSource } from "../domain/ports/position-source";
import type { RoadNetworkSource } from "../domain/ports/road-network-source";
import type { SpeedLimitSource } from "../domain/ports/speed-limit-source";
import type { TripStore } from "../domain/ports/trip-store";
import type { TripsApi } from "../domain/ports/trips-api";
import { createChangeNotifier, ChangeNotifier } from "./change-notifier";
import { createDestinations, Destinations } from "./destinations";
import { createNavigationController, NavigationController } from "./navigation-controller";
import { createPlaceVisits, PlaceVisits } from "./place-visits";
import { createStatistics } from "./statistics";
import { createSyncCoordinator, SyncCoordinator } from "./sync-coordinator";
import { createTripHistory, TripHistory } from "./trip-history";
import { createTripRecorder, TripRecorder } from "./trip-recorder";
import { createTripSync, TripSync } from "./trip-sync";

export interface NavigationModuleDeps {
  /** Recherche de lieux : serveur. */
  readonly places: PlaceCatalog;
  /** Réseau pour le calcul d'itinéraire : simulé (aucun endpoint de routage côté serveur). */
  readonly network: RoadNetworkSource;
  readonly positions: PositionSource;
  readonly fallbackOrigin: GeoPoint;
  /** Trajets en local : base SQLite. */
  readonly store: TripStore;
  /** Copie locale des destinations, lieux choisis, file d'attente. */
  readonly cache: LocalCache;
  /** Trajets, points, évaluation : serveur. */
  readonly api: TripsApi;
  /** Destinations : serveur (copiées en local). */
  readonly destinationRepository: DestinationRepository;
  /** Limites de vitesse : serveur. */
  readonly speedLimits: SpeedLimitSource;
  /** Détection de la connexion : une synchronisation part au retour du réseau. */
  readonly connectivity: Connectivity;
  /** Le score est-il demandé au serveur ? (en pause actuellement) */
  readonly scoring: boolean;
  readonly clock?: () => number;
}

export interface NavigationModule {
  readonly controller: NavigationController;
  readonly history: TripHistory;
  readonly destinations: Destinations;
  readonly visits: PlaceVisits;
  readonly statistics: ReturnType<typeof createStatistics>;
  readonly sync: TripSync;
  readonly coordinator: SyncCoordinator;
  readonly changes: ChangeNotifier;
  readonly recorder: TripRecorder;
}

/** Assemble la navigation : guidage, enregistrement local, synchronisation incrémentale, historique, statistiques. */
export function createNavigationModule(deps: NavigationModuleDeps): NavigationModule {
  const clock = deps.clock ?? Date.now;
  const recorder = createTripRecorder(deps.store);
  const trips = createTripSync(deps.store, deps.api, clock, deps.scoring);
  const changes = createChangeNotifier();
  const destinations = createDestinations(deps.cache, deps.destinationRepository);
  const visits = createPlaceVisits(deps.cache, clock);
  const coordinator = createSyncCoordinator({
    store: deps.store,
    api: deps.api,
    cache: deps.cache,
    trips,
    destinations,
    changes,
    clock,
    scoring: deps.scoring,
  });
  // Retour du réseau : on envoie ce qui attend et on rafraîchit la base locale.
  deps.connectivity.subscribe((online) => {
    if (online) void coordinator.syncAll();
  });
  const controller = createNavigationController({
    places: deps.places,
    network: deps.network,
    positions: deps.positions,
    fallbackOrigin: deps.fallbackOrigin,
    recorder,
    speedLimits: deps.speedLimits,
    onTripFinished: (tripId) => {
      void trips.syncTrip(tripId).then(() => changes.emit());
    },
    onDestinationChosen: (place) => {
      void visits.record(place);
    },
    clock,
  });
  return {
    controller,
    recorder,
    sync: trips,
    coordinator,
    changes,
    history: createTripHistory(deps.store, deps.api),
    destinations,
    visits,
    statistics: createStatistics(deps.store),
  };
}
