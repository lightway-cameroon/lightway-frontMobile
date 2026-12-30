import type { RouteStep } from "./route";

/** Avancée du conducteur sur l'itinéraire, recalculée à chaque position. */
export interface NavigationProgress {
  readonly distanceTravelledM: number;
  readonly remainingM: number;
  readonly remainingS: number;
  readonly offRouteM: number;
  readonly nextStep: RouteStep | null;
  readonly distanceToNextM: number | null;
  readonly arrived: boolean;
}
