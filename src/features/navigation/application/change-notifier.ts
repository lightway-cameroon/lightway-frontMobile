/** Notifie les écrans qu'une donnée locale a changé (après une synchronisation, par exemple). */
export interface ChangeNotifier {
  subscribe(listener: () => void): () => void;
  emit(): void;
}

export function createChangeNotifier(): ChangeNotifier {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit() {
      listeners.forEach((listener) => listener());
    },
  };
}
