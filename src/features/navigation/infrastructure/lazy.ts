/**
 * Ouvre une ressource de façon asynchrone (SQLite) tout en restant utilisable de manière
 * synchrone par la racine de composition : chaque appel attend l'ouverture.
 */
export function createLazy<T extends object>(open: () => Promise<T>): T {
  const ready = open();
  return new Proxy({} as T, {
    get: (_target, key: string) => async (...args: unknown[]) => {
      const target = await ready;
      const method = (target as unknown as Record<string, (...a: unknown[]) => unknown>)[key];
      return method.apply(target, args);
    },
  });
}
