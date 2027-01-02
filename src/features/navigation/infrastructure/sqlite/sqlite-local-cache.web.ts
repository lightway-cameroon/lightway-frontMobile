import type { LocalCache } from "../../domain/ports/local-cache";
import { createMemoryLocalCache } from "../memory/memory-local-cache";

/** Web : pas de SQLite (WebAssembly non configuré) : la base locale est en mémoire. */
export async function createSqliteLocalCache(): Promise<LocalCache> {
  return createMemoryLocalCache();
}
