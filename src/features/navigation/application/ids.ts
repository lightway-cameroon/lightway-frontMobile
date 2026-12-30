/** Identifiant de trajet généré sur le téléphone (clientTripId, format UUID v4). */
export function newTripId(): string {
  const hex = (n: number) => Math.floor(Math.random() * n).toString(16);
  const part = (len: number) => Array.from({ length: len }, () => hex(16)).join("");
  return `${part(8)}-${part(4)}-4${part(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${part(3)}-${part(12)}`;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
