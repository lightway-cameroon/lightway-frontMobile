import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { RoadNetwork } from "../../domain/entities/road-network";
import type { TripPoint } from "../../domain/entities/trip";
import type { CreatedTrip, PointsResult, TripEvaluation, TripsApi } from "../../domain/ports/trips-api";
import { speedLimitAt } from "../../domain/services/speed-limit";
import { buildFacts, findExcessEpisodes, hasSeqGaps, scoreTrip } from "../../domain/services/trip-analysis";

const MIN_POINTS = 10;
const MIN_DURATION_S = 60;
const MAX_PLAUSIBLE_SPEED_KMH = 200;

/**
 * Service de trajets simulé, en mémoire. Il reproduit le comportement attendu du backend :
 * idempotence par clientTripId et par seq, points invalides refusés, évaluation calculée
 * à la fin. `failNext(n)` simule n coupures de réseau pour tester la reprise.
 */
export function createSimulatedTripsApi(network: RoadNetwork) {
  const byClientId = new Map<string, string>();
  const pointsByTrip = new Map<string, Map<number, TripPoint>>();
  const endedAt = new Map<string, string>();
  let counter = 0;
  let failures = 0;

  const outage = (): AppError | null => {
    if (failures > 0) {
      failures -= 1;
      return { code: "SERVICE_UNAVAILABLE" };
    }
    return null;
  };

  const api: TripsApi & { failNext(count: number): void } = {
    failNext(count) {
      failures = count;
    },

    async createTrip({ clientTripId }): Promise<Result<CreatedTrip, AppError>> {
      const down = outage();
      if (down) return err(down);
      const existing = byClientId.get(clientTripId);
      if (existing) return ok({ tripId: existing });
      counter += 1;
      const tripId = `srv-${counter}`;
      byClientId.set(clientTripId, tripId);
      pointsByTrip.set(tripId, new Map());
      return ok({ tripId });
    },

    async sendPoints(tripId, points): Promise<Result<PointsResult, AppError>> {
      const down = outage();
      if (down) return err(down);
      const store = pointsByTrip.get(tripId);
      if (!store) return err({ code: "NOT_FOUND" });
      let accepted = 0;
      let duplicates = 0;
      const rejectedSeqs: number[] = [];
      for (const point of points) {
        const plausible =
          Number.isFinite(point.latitude) &&
          Number.isFinite(point.longitude) &&
          point.speedKmh >= 0 &&
          point.speedKmh <= MAX_PLAUSIBLE_SPEED_KMH;
        if (!plausible) {
          rejectedSeqs.push(point.seq);
          continue;
        }
        if (store.has(point.seq)) {
          duplicates += 1;
        } else {
          store.set(point.seq, point);
          accepted += 1;
        }
      }
      return ok({ accepted, duplicates, rejectedSeqs });
    },

    async endTrip(tripId, at): Promise<Result<{ status: string }, AppError>> {
      const down = outage();
      if (down) return err(down);
      if (!pointsByTrip.has(tripId)) return err({ code: "NOT_FOUND" });
      endedAt.set(tripId, at);
      return ok({ status: "TERMINE" });
    },

    async getEvaluation(tripId): Promise<Result<TripEvaluation, AppError>> {
      const down = outage();
      if (down) return err(down);
      const store = pointsByTrip.get(tripId);
      if (!store) return err({ code: "NOT_FOUND" });
      const points = [...store.values()].sort((a, b) => a.seq - b.seq);
      const limitAt = (p: TripPoint) => speedLimitAt(network, { latitude: p.latitude, longitude: p.longitude });
      const episodes = findExcessEpisodes(points, limitAt);
      const facts = buildFacts(points, episodes, limitAt);
      const durationS =
        points.length > 1 ? (Date.parse(points[points.length - 1].recordedAt) - Date.parse(points[0].recordedAt)) / 1000 : 0;

      if (points.length < MIN_POINTS || durationS < MIN_DURATION_S) {
        return ok({ score: null, evaluation: "NON_EVALUABLE", excessCount: episodes.length, facts });
      }
      const evaluation = hasSeqGaps(points) ? "INCOMPLET" : "EVALUE";
      return ok({ score: scoreTrip(episodes), evaluation, excessCount: episodes.length, facts });
    },
  };
  return api;
}
