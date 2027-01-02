// API publique du module navigation.
export { createNavigationModule } from "./application/navigation-module";
export type { NavigationController, NavigationState, NavigationMode } from "./application/navigation-controller";
export { NavigationProvider, useNavigation, useNavigationModule } from "./presentation/navigation-provider";
export { NavigationMap } from "./presentation/map/NavigationMap";
export { viewFromState, traceView } from "./presentation/map/map-view";
export type { MapView, MapMarker } from "./presentation/map/map-view";
export { describeStep, formatDistance, formatDuration, tripStatusLabel } from "./presentation/describe";
export type { Place } from "./domain/entities/place";
export type { GeoPoint } from "./domain/entities/geo";
export type { Route, RouteStep } from "./domain/entities/route";
export type { NavigationProgress } from "./domain/entities/navigation-progress";
export type { StoredTrip, TripPoint, TripFact, TripStatus, Evaluation } from "./domain/entities/trip";
export type { SavedDestination } from "./domain/entities/saved-destination";
export type { NavigationModule } from "./application/navigation-module";
export { BottomSheet } from "./presentation/ui/BottomSheet";
export { ManeuverCard, maneuverIcon } from "./presentation/ui/ManeuverCard";
export { NAV } from "./presentation/ui/navigation-style";
