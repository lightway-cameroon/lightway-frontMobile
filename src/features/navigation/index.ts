// API publique du module navigation.
export { createNavigationModule } from "./application/navigation-module";
export type { NavigationModule } from "./application/navigation-module";
export type { NavigationUseCases } from "./application/use-cases";
export { createSimulatedMapSceneSource } from "./infrastructure/simulated/simulated-map-scene-source";
export { NavigationProvider, useHomeMapScene } from "./presentation/navigation-provider";
export type { HomeMapState } from "./presentation/navigation-provider";
export { OsmMap } from "./presentation/map/OsmMap";
export { ProvenanceLegend } from "./presentation/map/ProvenanceLegend";
export type { MapScene, Provenance, SpeedSegment, GeoPoint } from "./domain/entities/map-scene";
