import type { AppError, Result } from "@/shared/domain/result";
import type { PositionFix } from "../domain/entities/fix";
import type { Place } from "../domain/entities/place";
import type { StoredTrip, TripPoint } from "../domain/entities/trip";
import type { TripStore } from "../domain/ports/trip-store";
import { distanceM } from "../domain/services/geo";
import { recordingIntervalS } from "../domain/services/recording-policy";

export interface ActiveTrip {
  readonly id: string;
  readonly startedAt: string;
  readonly destination: Place;
  readonly plannedLengthM: number;
  readonly knownDistanceM: number;
}

export interface TripRecorder {
  start(trip: ActiveTrip): Promise<Result<void, AppError>>;
  /** Enregistre une mesure si l'intervalle du palier est écoulé. Renvoie la vitesse calculée. */
  onFix(fix: PositionFix): Promise<number>;
  finish(endedAt: string, distanceM: number): Promise<Result<void, AppError>>;
  discard(): Promise<Result<void, AppError>>;
  activeTripId(): string | null;
  pointCount(): number;
}

/**
 * Enregistrement local pendant le guidage (backlog H-3a) : chaque point est écrit
 * dans la base dès sa mesure, numéroté par seq, à la fréquence du palier de distance.
 */
export function createTripRecorder(store: TripStore): TripRecorder {
  let active: ActiveTrip | null = null;
  let travelledM = 0;
  let seq = 0;
  let lastStoredMs = -Infinity;
  let previous: PositionFix | null = null;

  return {
    async start(trip) {
      active = trip;
      travelledM = 0;
      seq = 0;
      lastStoredMs = -Infinity;
      previous = null;
      const stored: StoredTrip = {
        id: trip.id,
        startedAt: trip.startedAt,
        endedAt: null,
        status: "EN_COURS",
        destinationId: trip.destination.id,
        destinationName: trip.destination.name,
        destination: trip.destination.position,
        plannedLengthM: trip.plannedLengthM,
        distanceM: 0,
        serverTripId: null,
        sentUpToSeq: 0,
        score: null,
        evaluation: null,
        excessCount: 0,
        facts: null,
        attempts: 0,
        nextAttemptAt: 0,
        lastError: null,
      };
      return store.saveTrip(stored);
    },

    async onFix(fix) {
      if (!active) return 0;
      let speedKmh = 0;
      if (previous) {
        const elapsedS = (fix.timestamp - previous.timestamp) / 1000;
        const stepM = distanceM(previous.point, fix.point);
        if (elapsedS > 0) speedKmh = (stepM / elapsedS) * 3.6;
        travelledM += stepM;
      }
      previous = fix;

      const knownOrTravelled = active.knownDistanceM > 0 ? active.knownDistanceM : travelledM;
      const intervalMs = recordingIntervalS(knownOrTravelled) * 1000;
      if (fix.timestamp - lastStoredMs >= intervalMs) {
        lastStoredMs = fix.timestamp;
        seq += 1;
        const point: TripPoint = {
          seq,
          recordedAt: new Date(fix.timestamp).toISOString(),
          latitude: fix.point.latitude,
          longitude: fix.point.longitude,
          speedKmh: Math.round(speedKmh * 10) / 10,
          accuracyM: fix.accuracyM,
          headingDeg: fix.headingDeg,
        };
        await store.appendPoint(active.id, point);
      }
      return speedKmh;
    },

    async finish(endedAt, finalDistanceM) {
      if (!active) return { ok: true, value: undefined };
      const id = active.id;
      active = null;
      return store.updateTrip(id, { endedAt, status: "A_ENVOYER", distanceM: finalDistanceM, nextAttemptAt: 0 });
    },

    async discard() {
      if (!active) return { ok: true, value: undefined };
      const id = active.id;
      active = null;
      return store.deleteTrip(id);
    },

    activeTripId: () => active?.id ?? null,
    pointCount: () => seq,
  };
}
