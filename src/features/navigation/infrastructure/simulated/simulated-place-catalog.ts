import { ok } from "@/shared/domain/result";
import type { Place } from "../../domain/entities/place";
import type { PlaceCatalog } from "../../domain/ports/place-catalog";
import { SIMULATED_PLACES } from "./simulated-network-data";

const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = 10;

/** Retire les accents et met en minuscules, pour une recherche tolérante. */
export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function createSimulatedPlaceCatalog(): PlaceCatalog {
  return {
    async search(query) {
      const needle = normalizeText(query);
      if (needle.length < MIN_QUERY_LENGTH) return ok([] as Place[]);
      const matches = SIMULATED_PLACES.filter(
        (place) => normalizeText(place.name).includes(needle) || normalizeText(place.address).includes(needle),
      );
      return ok(matches.slice(0, MAX_RESULTS));
    },
  };
}
