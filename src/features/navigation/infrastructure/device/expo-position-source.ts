import * as Location from "expo-location";
import { err, ok } from "@/shared/domain/result";
import type { PositionFix } from "../../domain/entities/fix";
import type { PositionSource } from "../../domain/ports/position-source";

async function hasPermission(): Promise<boolean> {
  try {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.granted) return true;
    const requested = await Location.requestForegroundPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

/** Cap valide seulement s'il est positif : l'API renvoie -1 quand il est inconnu. */
const toHeading = (heading: number | null | undefined): number | null =>
  heading === null || heading === undefined || heading < 0 ? null : heading;

function fromLocation(location: Location.LocationObject): PositionFix {
  return {
    point: { latitude: location.coords.latitude, longitude: location.coords.longitude },
    headingDeg: toHeading(location.coords.heading),
    accuracyM: location.coords.accuracy ?? null,
    timestamp: location.timestamp,
  };
}

/** Position GPS réelle du téléphone (premier plan), avec cap et précision. */
export function createExpoPositionSource(): PositionSource {
  return {
    async current() {
      if (!(await hasPermission())) return err({ code: "LOCATION_UNAVAILABLE" });
      try {
        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        return ok(fromLocation(location));
      } catch {
        return err({ code: "LOCATION_UNAVAILABLE" });
      }
    },

    async watch(onFix) {
      if (!(await hasPermission())) return err({ code: "LOCATION_UNAVAILABLE" });
      try {
        const subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3 },
          (location) => onFix(fromLocation(location)),
        );
        return ok(() => subscription.remove());
      } catch {
        return err({ code: "LOCATION_UNAVAILABLE" });
      }
    },
  };
}
