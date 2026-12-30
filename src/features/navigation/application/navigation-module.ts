import type { GeoPoint } from "../domain/entities/geo";
import type { PlaceCatalog } from "../domain/ports/place-catalog";
import type { PositionSource } from "../domain/ports/position-source";
import type { RoadNetworkSource } from "../domain/ports/road-network-source";
import type { TripStore } from "../domain/ports/trip-store";
import type { TripsApi } from "../domain/ports/trips-api";
import { createNavigationController, NavigationController } from "./navigation-controller";
import { createDestinations, Destinations } from "./destinations";
import { createTripHistory, TripHistory } from "./trip-history";
import { createTripRecorder, TripRecorder } from "./trip-recorder";
import { createTripSync, TripSync } from "./trip-sync";

export interface NavigationModuleDeps {
  readonly places: PlaceCatalog;
  readonly network: RoadNetworkSource;
  readonly positions: PositionSource;
  readonly fallbackOrigin: GeoPoint;
  readonly store: TripStore;
  readonly api: TripsApi;
  readonly clock?: () => number;
}

export interface NavigationModule {
  readonly controller: NavigationController;
  readonly history: TripHistory;
  readonly destinations: Destinations;
  readonly sync: TripSync;
  readonly recorder: TripRecorder;
}

/** Assemble la navigation, l'enregistrement, l'envoi, l'historique et les destinations. */
export function createNavigationModule(deps: NavigationModuleDeps): NavigationModule {
  const clock = deps.clock ?? Date.now;
  const recorder = createTripRecorder(deps.store);
  const sync = createTripSync(deps.store, deps.api, clock);
  const controller = createNavigationController({
    places: deps.places,
    network: deps.network,
    positions: deps.positions,
    fallbackOrigin: deps.fallbackOrigin,
    recorder,
    onTripFinished: (tripId) => {
      void sync.syncTrip(tripId);
    },
    clock,
  });
  return {
    controller,
    recorder,
    sync,
    history: createTripHistory(deps.store, deps.api),
    destinations: createDestinations(deps.store),
  };
}
