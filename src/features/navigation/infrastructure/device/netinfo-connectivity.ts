import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import type { Connectivity } from "../../domain/ports/connectivity";

/** Connexion détectée par le système (NetInfo) : en ligne si l'accès à Internet est confirmé ou probable. */
export function createNetInfoConnectivity(): Connectivity {
  let online = true;
  const listeners = new Set<(value: boolean) => void>();

  const toOnline = (state: NetInfoState) => state.isConnected === true && state.isInternetReachable !== false;

  const update = (state: NetInfoState) => {
    const next = toOnline(state);
    if (next === online) return;
    online = next;
    listeners.forEach((listener) => listener(next));
  };

  NetInfo.addEventListener(update);
  void NetInfo.fetch().then(update);

  return {
    isOnline: () => online,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
