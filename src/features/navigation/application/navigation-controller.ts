import type { AppError, AppErrorCode, Result } from "@/shared/domain/result";
import { err, ok } from "@/shared/domain/result";
import type { GeoPoint } from "../domain/entities/geo";
import type { PositionFix } from "../domain/entities/fix";
import type { NavigationProgress } from "../domain/entities/navigation-progress";
import type { Place } from "../domain/entities/place";
import type { RoadNetwork } from "../domain/entities/road-network";
import type { Route } from "../domain/entities/route";
import type { PlaceCatalog } from "../domain/ports/place-catalog";
import type { PositionSource } from "../domain/ports/position-source";
import type { RoadNetworkSource } from "../domain/ports/road-network-source";
import { bearingDeg, distanceM } from "../domain/services/geo";
import { computeProgress } from "../domain/services/navigation-progress";
import { planRoute } from "../domain/services/route-planner";
import { pointAtDistance } from "../domain/services/route-replay";
import { speedLimitAt } from "../domain/services/speed-limit";
import type { TripRecorder } from "./trip-recorder";
import { newTripId } from "./ids";

/** Vitesse de la conduite simulée et période de mise à jour simulée. */
export const SIMULATION_SPEED_KMH = 40;
const SIMULATION_TICK_MS = 1000;

export type NavigationMode = "gps" | "simulated";

export type NavigationState =
  | { readonly status: "idle"; readonly position: GeoPoint | null }
  | { readonly status: "planning" }
  | {
      readonly status: "preview";
      readonly routeId: number;
      readonly route: Route;
      readonly origin: GeoPoint;
      readonly originIsFallback: boolean;
    }
  | {
      readonly status: "navigating";
      readonly routeId: number;
      readonly route: Route;
      readonly mode: NavigationMode;
      readonly tripId: string;
      readonly fix: PositionFix;
      readonly progress: NavigationProgress;
      readonly speedKmh: number;
      readonly limitKmh: number | null;
      readonly pointCount: number;
    }
  | { readonly status: "error"; readonly code: AppErrorCode; readonly position: GeoPoint | null };

export interface NavigationController {
  getState(): NavigationState;
  subscribe(listener: () => void): () => void;
  search(query: string): Promise<Result<Place[], AppError>>;
  locate(): Promise<void>;
  preview(place: Place): Promise<Result<void, AppError>>;
  start(mode: NavigationMode): Promise<Result<void, AppError>>;
  /** Termine le trajet : enregistrement clos, envoi lancé en arrière-plan. */
  stop(): void;
  /** Annule le trajet en cours : rien n'est envoyé, les points locaux sont supprimés. */
  discardTrip(): Promise<void>;
  cancelPreview(): void;
}

export interface ControllerDeps {
  readonly places: PlaceCatalog;
  readonly network: RoadNetworkSource;
  readonly positions: PositionSource;
  readonly fallbackOrigin: GeoPoint;
  readonly recorder: TripRecorder;
  /** Appelé à la fin d'un trajet : l'envoi se fait en arrière-plan. */
  readonly onTripFinished: (tripId: string) => void;
  readonly clock: () => number;
}

export function createNavigationController(deps: ControllerDeps): NavigationController {
  const { places, network, positions, fallbackOrigin, recorder, onTripFinished, clock } = deps;
  let state: NavigationState = { status: "idle", position: null };
  const listeners = new Set<() => void>();
  let routeCounter = 0;
  let cachedNetwork: RoadNetwork | null = null;
  let stopWatching: (() => void) | null = null;
  let simulationTimer: ReturnType<typeof setInterval> | null = null;
  let previousFix: PositionFix | null = null;

  const setState = (next: NavigationState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const lastKnownPosition = (): GeoPoint | null => {
    if (state.status === "navigating") return state.fix.point;
    if (state.status === "preview") return state.origin;
    if (state.status === "idle" || state.status === "error") return state.position;
    return null;
  };

  const clearMotion = () => {
    stopWatching?.();
    stopWatching = null;
    if (simulationTimer !== null) clearInterval(simulationTimer);
    simulationTimer = null;
  };

  const loadNetwork = async (): Promise<Result<RoadNetwork, AppError>> => {
    if (cachedNetwork) return ok(cachedNetwork);
    const loaded = await network.load();
    if (loaded.ok) cachedNetwork = loaded.value;
    return loaded;
  };

  /** Traite une mesure : avancée, enregistrement, vitesse et limite. */
  const handleFix = async (fix: PositionFix) => {
    if (state.status !== "navigating") return;
    const { routeId, route, tripId } = state;
    const progress = computeProgress(route, fix.point);
    const speedKmh = await recorder.onFix(fix);
    // La navigation a pu être arrêtée pendant l'écriture : on ne touche plus à l'état.
    if (state.status !== "navigating" || state.routeId !== routeId) return;
    previousFix = fix;
    const limitKmh = cachedNetwork ? speedLimitAt(cachedNetwork, fix.point) : null;
    setState({
      status: "navigating",
      routeId,
      route,
      mode: state.mode,
      tripId,
      fix,
      progress,
      speedKmh,
      limitKmh,
      pointCount: recorder.pointCount(),
    });
  };

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async search(query) {
      return places.search(query);
    },

    async locate() {
      const position = await positions.current();
      setState({ status: "idle", position: position.ok ? position.value.point : null });
    },

    async preview(place) {
      setState({ status: "planning" });
      const graph = await loadNetwork();
      if (!graph.ok) {
        setState({ status: "error", code: graph.error.code, position: lastKnownPosition() });
        return graph;
      }

      const current = await positions.current();
      const origin = current.ok ? current.value.point : fallbackOrigin;
      const route = planRoute(graph.value, origin, place);
      if (route === null) {
        setState({ status: "error", code: "NO_ROUTE", position: origin });
        return err({ code: "NO_ROUTE" });
      }
      routeCounter += 1;
      setState({ status: "preview", routeId: routeCounter, route, origin, originIsFallback: !current.ok });
      return ok(undefined);
    },

    async start(mode) {
      if (state.status !== "preview") return err({ code: "UNKNOWN" });
      const { route, routeId, origin } = state;
      clearMotion();

      if (mode === "gps") {
        const watching = await positions.watch((fix) => void handleFix(fix));
        if (!watching.ok) {
          setState({ status: "preview", routeId, route, origin, originIsFallback: false });
          return err({ code: "LOCATION_UNAVAILABLE" });
        }
        stopWatching = watching.value;
      }

      // Le trajet commence : ouverture de l'enregistrement local (distance connue).
      const tripId = newTripId();
      const startedAt = new Date(clock()).toISOString();
      await recorder.start({
        id: tripId,
        startedAt,
        destination: route.destination,
        plannedLengthM: route.lengthM,
        knownDistanceM: route.lengthM,
      });
      previousFix = null;
      const first: PositionFix = { point: origin, headingDeg: null, accuracyM: null, timestamp: clock() };
      setState({
        status: "navigating",
        routeId,
        route,
        mode,
        tripId,
        fix: first,
        progress: computeProgress(route, origin),
        speedKmh: 0,
        limitKmh: cachedNetwork ? speedLimitAt(cachedNetwork, origin) : null,
        pointCount: 0,
      });
      await handleFix(first);

      if (mode === "simulated") {
        const metersPerTick = (SIMULATION_SPEED_KMH / 3.6) * (SIMULATION_TICK_MS / 1000);
        let travelled = 0;
        simulationTimer = setInterval(() => {
          travelled = Math.min(route.lengthM, travelled + metersPerTick);
          const point = pointAtDistance(route.points, route.cumulativeM, travelled);
          const heading = previousFix ? bearingDeg(previousFix.point, point) : null;
          void handleFix({ point, headingDeg: heading, accuracyM: 5, timestamp: clock() });
          if (travelled >= route.lengthM) clearMotion();
        }, SIMULATION_TICK_MS);
      }
      return ok(undefined);
    },

    stop() {
      if (state.status === "navigating") {
        const { tripId, progress } = state;
        const endedAt = new Date(clock()).toISOString();
        clearMotion();
        void recorder.finish(endedAt, progress.distanceTravelledM).then(() => onTripFinished(tripId));
        setState({ status: "idle", position: lastKnownPosition() });
        return;
      }
      clearMotion();
      setState({ status: "idle", position: lastKnownPosition() });
    },

    async discardTrip() {
      if (state.status !== "navigating") return;
      clearMotion();
      await recorder.discard();
      setState({ status: "idle", position: lastKnownPosition() });
    },

    cancelPreview() {
      clearMotion();
      setState({ status: "idle", position: lastKnownPosition() });
    },
  };
}

/** Distance entre deux mesures, en mètres (exposée pour les tests). */
export { distanceM };
