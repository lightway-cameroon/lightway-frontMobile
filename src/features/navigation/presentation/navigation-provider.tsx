import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import type { AppErrorCode } from "@/shared/domain/result";
import type { NavigationModule } from "../application/navigation-module";
import type { MapScene } from "../domain/entities/map-scene";

const NavigationContext = createContext<NavigationModule | null>(null);

export function NavigationProvider({ value, children }: { value: NavigationModule; children: ReactNode }) {
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

function useNavigationModule(): NavigationModule {
  const module = useContext(NavigationContext);
  if (!module) throw new Error("useHomeMapScene doit être utilisé sous NavigationProvider");
  return module;
}

export type HomeMapState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly scene: MapScene }
  | { readonly status: "error"; readonly code: AppErrorCode };

/** État de la carte d'accueil : chargement, prête, ou erreur. */
export function useHomeMapScene(): HomeMapState {
  const navigation = useNavigationModule();
  const [state, setState] = useState<HomeMapState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void navigation.useCases.loadHomeMapScene().then((result) => {
      if (!active) return;
      setState(result.ok ? { status: "ready", scene: result.value } : { status: "error", code: result.error.code });
    });
    return () => {
      active = false;
    };
  }, [navigation]);

  return state;
}
