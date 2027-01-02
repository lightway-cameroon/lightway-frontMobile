import type { GeoPoint } from "../../domain/entities/geo";
import type { TripFact, TripPoint } from "../../domain/entities/trip";
import type { NavigationState } from "../../application/navigation-controller";
import { pointAtDistance } from "../../domain/services/route-replay";

export type MarkerKind = "START" | "END" | "EXCESS" | "LIMIT";

export interface MapMarker {
  readonly position: GeoPoint;
  readonly kind: MarkerKind;
}

/** Ce que la carte doit afficher à un instant donné. */
export interface MapView {
  readonly center: GeoPoint;
  readonly zoom: number;
  /** Position du conducteur (ou null). */
  readonly position: GeoPoint | null;
  /** Cap du conducteur en degrés, pour orienter la flèche (ou null). */
  readonly heading: number | null;
  /** Précision GPS en mètres, dessinée en cercle autour de la position (ou null). */
  readonly accuracyM: number | null;
  /** Itinéraire prévu, affiché en pointillé. */
  readonly route: readonly GeoPoint[] | null;
  /** Partie déjà parcourue (guidage) ou trace complète (détail d'un trajet). */
  readonly traveled: readonly GeoPoint[] | null;
  readonly destination: GeoPoint | null;
  readonly markers: readonly MapMarker[];
  /** Vrai pendant le guidage : la carte suit la position. */
  readonly follow: boolean;
  /** Change à chaque nouvel itinéraire ou trace : la carte se cadre dessus. */
  readonly fitKey: number;
  /** Change à chaque demande de recentrage. */
  readonly recenterKey: number;
}

/** Centre affiché quand aucune position n'est connue. */
export const DEFAULT_CENTER: GeoPoint = { latitude: 3.87, longitude: 11.52 };

const EMPTY: MapView = {
  center: DEFAULT_CENTER,
  zoom: 15,
  position: null,
  heading: null,
  accuracyM: null,
  route: null,
  traveled: null,
  destination: null,
  markers: [],
  follow: false,
  fitKey: 0,
  recenterKey: 0,
};

/** Vue de la carte pour l'état de navigation (aperçu, guidage, repos). */
export function viewFromState(state: NavigationState, recenterKey = 0): MapView {
  switch (state.status) {
    case "idle":
    case "error":
      return { ...EMPTY, position: state.position, center: state.position ?? DEFAULT_CENTER };
    case "planning":
      return EMPTY;
    case "preview":
      return {
        ...EMPTY,
        center: state.origin,
        position: state.origin,
        route: state.route.points,
        destination: state.route.destination.position,
        fitKey: state.routeId,
      };
    case "navigating": {
      const travelled = state.progress.distanceTravelledM;
      const { points, cumulativeM } = state.route;
      const done = points.filter((_, i) => cumulativeM[i] <= travelled);
      done.push(pointAtDistance(points, cumulativeM, travelled));
      return {
        ...EMPTY,
        center: state.fix.point,
        zoom: 17,
        position: state.fix.point,
        heading: state.fix.headingDeg,
        accuracyM: state.fix.accuracyM,
        route: points,
        traveled: done,
        destination: state.route.destination.position,
        follow: true,
        fitKey: state.routeId,
        recenterKey,
      };
    }
  }
}

/** Vue d'un trajet enregistré : trace, départ, arrivée et faits (excès, changements de limite). */
export function traceView(points: readonly TripPoint[], facts: readonly TripFact[]): MapView {
  if (points.length === 0) return EMPTY;
  const trace = points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
  const first = trace[0];
  const last = trace[trace.length - 1];
  return {
    ...EMPTY,
    center: first,
    traveled: trace,
    markers: [
      { position: first, kind: "START" },
      { position: last, kind: "END" },
      ...facts.map((f) => ({ position: f.position, kind: f.kind === "EXCESS" ? ("EXCESS" as const) : ("LIMIT" as const) })),
    ],
    fitKey: 1,
  };
}
