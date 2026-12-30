import type { AppError, Result } from "@/shared/domain/result";
import type { MapScene } from "../domain/entities/map-scene";
import type { MapSceneSource } from "../domain/ports/map-scene-source";

export interface NavigationUseCases {
  /** Charge la carte affichée sur l'accueil. */
  loadHomeMapScene(): Promise<Result<MapScene, AppError>>;
}

export function createNavigationUseCases({ mapScenes }: { mapScenes: MapSceneSource }): NavigationUseCases {
  return {
    loadHomeMapScene: () => mapScenes.load(),
  };
}
