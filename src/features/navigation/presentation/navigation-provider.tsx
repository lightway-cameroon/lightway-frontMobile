import { createContext, ReactNode, useContext, useSyncExternalStore } from "react";
import type { NavigationController, NavigationState } from "../application/navigation-controller";
import type { NavigationModule } from "../application/navigation-module";

const NavigationContext = createContext<NavigationModule | null>(null);

export function NavigationProvider({ value, children }: { value: NavigationModule; children: ReactNode }) {
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

/** Module navigation complet : contrôleur, historique, destinations, synchronisation. */
export function useNavigationModule(): NavigationModule {
  const module = useContext(NavigationContext);
  if (!module) throw new Error("useNavigationModule doit être utilisé sous NavigationProvider");
  return module;
}

/** État de la navigation et accès au contrôleur, mis à jour automatiquement. */
export function useNavigation(): { state: NavigationState; actions: NavigationController } {
  const controller = useNavigationModule().controller;
  const state = useSyncExternalStore(controller.subscribe, controller.getState, controller.getState);
  return { state, actions: controller };
}
