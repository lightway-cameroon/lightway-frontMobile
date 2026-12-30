import type { GeoPoint } from "../entities/geo";
import type { NavigationProgress } from "../entities/navigation-progress";
import type { Route } from "../entities/route";
import { projectOnPolyline } from "./geo";

/** Au-delà de cet écart au tracé (50 m, à valider), le conducteur est considéré hors itinéraire. */
export const OFF_ROUTE_THRESHOLD_M = 50;
/** Distance d'arrivée : en dessous, la destination est atteinte. */
export const ARRIVAL_RADIUS_M = 25;
/** Une manœuvre est considérée passée une fois dépassée de cette distance. */
const STEP_PASSED_M = 15;

/** Recalcule l'avancée à partir de la position courante. */
export function computeProgress(route: Route, position: GeoPoint): NavigationProgress {
  const projection = projectOnPolyline(position, route.points, route.cumulativeM);
  const travelled = projection.distanceAlongM;
  const remainingM = Math.max(0, route.lengthM - travelled);
  const remainingS = route.lengthM > 0 ? (route.durationS * remainingM) / route.lengthM : 0;
  const nextStep =
    route.steps.find((step) => step.distanceFromStartM >= travelled - STEP_PASSED_M) ?? null;

  return {
    distanceTravelledM: travelled,
    remainingM,
    remainingS,
    offRouteM: projection.distanceFromPointM,
    nextStep,
    distanceToNextM: nextStep ? Math.max(0, nextStep.distanceFromStartM - travelled) : null,
    arrived: remainingM <= ARRIVAL_RADIUS_M,
  };
}
