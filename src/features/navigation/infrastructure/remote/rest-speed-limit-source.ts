import type { HttpClient } from "@/core/network/http-client";
import type { GeoPoint } from "../../domain/entities/geo";
import type { SpeedLimitSource } from "../../domain/ports/speed-limit-source";

interface SpeedLimitResponseDto {
  limits: { limitKmh: number | null }[];
}

/** Limite de vitesse au point, calculée par le service navigation (POST /navigation/speed-limits). */
export function createRestSpeedLimitSource(http: HttpClient): SpeedLimitSource {
  return {
    async limitAt(point: GeoPoint, headingDeg: number | null): Promise<number | null> {
      const result = await http.request<SpeedLimitResponseDto>({
        method: "POST",
        path: "/navigation/speed-limits",
        body: {
          points: [{ latitude: point.latitude, longitude: point.longitude, ...(headingDeg !== null ? { headingDeg } : {}) }],
        },
        authenticated: true,
      });
      if (!result.ok) return null;
      return result.value.limits[0]?.limitKmh ?? null;
    },
  };
}
