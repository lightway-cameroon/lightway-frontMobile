import type { Provenance } from "../../domain/entities/map-scene";

/** Code visuel unique, identique sur toutes les cartes (backlog, section 2.3). */
export const PROVENANCE_STYLE: Record<Provenance, { readonly color: string; readonly dashArray?: string }> = {
  ADMIN: { color: "#1565C0" },
  OSM: { color: "#2E7D32" },
  DEFAULT: { color: "#FB6C00" },
  UNKNOWN: { color: "#9E9E9E", dashArray: "6 6" },
};
