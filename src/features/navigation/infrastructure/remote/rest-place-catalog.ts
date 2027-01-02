import type { HttpClient } from "@/core/network/http-client";
import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../../domain/entities/place";
import type { PlaceCatalog } from "../../domain/ports/place-catalog";

interface PlaceItemDto {
  id: string;
  name: string | null;
  address: string | null;
  latitude: number;
  longitude: number;
}

interface PlaceResponseDto {
  places: PlaceItemDto[];
  available: boolean;
}

/** Recherche de lieux sur le service navigation (GET /navigation/places). */
export function createRestPlaceCatalog(http: HttpClient): PlaceCatalog {
  return {
    async search(query: string): Promise<Result<Place[], AppError>> {
      const result = await http.request<PlaceResponseDto>({
        method: "GET",
        path: `/navigation/places?q=${encodeURIComponent(query.trim())}`,
        authenticated: true,
      });
      if (!result.ok) return err({ code: "NETWORK" });
      if (!result.value.available) return err({ code: "SERVICE_UNAVAILABLE" });
      return ok(
        result.value.places.map((p) => ({
          id: p.id,
          name: p.name ?? "",
          address: p.address ?? "",
          position: { latitude: p.latitude, longitude: p.longitude },
        })),
      );
    },
  };
}
