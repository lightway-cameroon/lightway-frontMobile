import type { MapSceneSource } from "../domain/ports/map-scene-source";
import { createNavigationUseCases, NavigationUseCases } from "./use-cases";

export interface NavigationModuleDeps {
  readonly mapScenes: MapSceneSource;
}

export interface NavigationModule {
  readonly useCases: NavigationUseCases;
}

/** Assemble le module navigation à partir des adaptateurs fournis par la racine de composition. */
export function createNavigationModule({ mapScenes }: NavigationModuleDeps): NavigationModule {
  return { useCases: createNavigationUseCases({ mapScenes }) };
}
