import type { AppError, Result } from "@/shared/domain/result";
import type { MapScene } from "../entities/map-scene";

/** Source des données de carte : simulée aujourd'hui, le service navigation demain. */
export interface MapSceneSource {
  load(): Promise<Result<MapScene, AppError>>;
}
