import type { TripStore } from "../domain/ports/trip-store";

/**
 * Ouvre le stockage de façon asynchrone (SQLite) tout en restant utilisable de manière
 * synchrone côté racine de composition : chaque appel attend l'ouverture.
 */
export function createLazyTripStore(open: () => Promise<TripStore>): TripStore {
  const ready = open();
  return new Proxy({} as TripStore, {
    get: (_target, key: string) => async (...args: unknown[]) => {
      const store = await ready;
      const method = (store as unknown as Record<string, (...a: unknown[]) => unknown>)[key];
      return method.apply(store, args);
    },
  });
}
