import { ok } from "@/shared/domain/result";
import type { MapScene } from "../../domain/entities/map-scene";
import type { MapSceneSource } from "../../domain/ports/map-scene-source";

/**
 * Données simulées autour de Yaoundé. Les quatre tronçons illustrent les quatre
 * provenances de limites ; la position est sur le premier point du second tronçon.
 */
const SIMULATED_SCENE: MapScene = {
  center: { latitude: 3.877, longitude: 11.527 },
  zoom: 14,
  position: { latitude: 3.869, longitude: 11.52 },
  isSimulated: true,
  segments: [
    {
      id: "seg-1",
      provenance: "ADMIN",
      speedLimitKmh: 50,
      points: [
        { latitude: 3.864, longitude: 11.512 },
        { latitude: 3.866, longitude: 11.516 },
        { latitude: 3.869, longitude: 11.52 },
      ],
    },
    {
      id: "seg-2",
      provenance: "OSM",
      speedLimitKmh: 70,
      points: [
        { latitude: 3.869, longitude: 11.52 },
        { latitude: 3.873, longitude: 11.525 },
        { latitude: 3.877, longitude: 11.529 },
      ],
    },
    {
      id: "seg-3",
      provenance: "DEFAULT",
      speedLimitKmh: 50,
      points: [
        { latitude: 3.877, longitude: 11.529 },
        { latitude: 3.881, longitude: 11.533 },
        { latitude: 3.884, longitude: 11.538 },
      ],
    },
    {
      id: "seg-4",
      provenance: "UNKNOWN",
      speedLimitKmh: null,
      points: [
        { latitude: 3.884, longitude: 11.538 },
        { latitude: 3.887, longitude: 11.542 },
        { latitude: 3.89, longitude: 11.546 },
      ],
    },
  ],
};

export function createSimulatedMapSceneSource(): MapSceneSource {
  return {
    async load() {
      return ok(SIMULATED_SCENE);
    },
  };
}
