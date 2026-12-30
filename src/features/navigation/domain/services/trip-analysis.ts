import type { GeoPoint } from "../entities/geo";
import type { TripFact, TripPoint } from "../entities/trip";

/** Marge au-dessus de la limite avant de parler d'excès, en km/h. */
export const EXCESS_MARGIN_KMH = 5;
/** Un excès ne compte qu'à partir de cette durée (backlog : score et excès). */
export const MIN_EXCESS_DURATION_S = 5;

export interface ExcessEpisode {
  readonly fromSeq: number;
  readonly toSeq: number;
  readonly durationS: number;
  readonly maxSpeedKmh: number;
  readonly limitKmh: number;
  readonly position: GeoPoint;
}

/** Temps écoulé entre deux points, en secondes. */
const secondsBetween = (a: TripPoint, b: TripPoint) =>
  (Date.parse(b.recordedAt) - Date.parse(a.recordedAt)) / 1000;

/**
 * Repère les épisodes d'excès de vitesse : au-dessus de la limite plus la marge,
 * pendant au moins MIN_EXCESS_DURATION_S. `limitAt` donne la limite au point.
 */
export function findExcessEpisodes(
  points: readonly TripPoint[],
  limitAt: (p: TripPoint) => number | null,
): ExcessEpisode[] {
  const episodes: ExcessEpisode[] = [];
  let start: number | null = null;
  let maxSpeed = 0;
  let limit = 0;

  const close = (endIndex: number) => {
    if (start === null) return;
    const first = points[start];
    const last = points[endIndex];
    const duration = secondsBetween(first, last);
    if (duration >= MIN_EXCESS_DURATION_S) {
      episodes.push({
        fromSeq: first.seq,
        toSeq: last.seq,
        durationS: duration,
        maxSpeedKmh: maxSpeed,
        limitKmh: limit,
        position: { latitude: first.latitude, longitude: first.longitude },
      });
    }
    start = null;
    maxSpeed = 0;
  };

  points.forEach((point, index) => {
    const currentLimit = limitAt(point);
    const over = currentLimit !== null && point.speedKmh > currentLimit + EXCESS_MARGIN_KMH;
    if (over) {
      if (start === null) start = index;
      maxSpeed = Math.max(maxSpeed, point.speedKmh);
      limit = currentLimit ?? limit;
    } else {
      close(index - 1 >= 0 ? index - 1 : index);
    }
  });
  if (start !== null) close(points.length - 1);
  return episodes;
}

/** Faits à afficher : chaque excès, et chaque changement de limite le long du trajet. */
export function buildFacts(
  points: readonly TripPoint[],
  episodes: readonly ExcessEpisode[],
  limitAt: (p: TripPoint) => number | null,
): TripFact[] {
  const facts: TripFact[] = episodes.map((e) => ({
    kind: "EXCESS" as const,
    position: e.position,
    label: `Excès : ${Math.round(e.maxSpeedKmh)} km/h pour une limite de ${e.limitKmh} km/h`,
  }));
  let previous: number | null = null;
  for (const point of points) {
    const current = limitAt(point);
    if (current !== null && previous !== null && current !== previous) {
      facts.push({
        kind: "LIMIT_CHANGE",
        position: { latitude: point.latitude, longitude: point.longitude },
        label: `Limite : ${previous} → ${current} km/h`,
      });
    }
    if (current !== null) previous = current;
  }
  return facts;
}

/** Points manquants dans la numérotation seq (trajet incomplet côté enregistrement). */
export function hasSeqGaps(points: readonly TripPoint[]): boolean {
  return points.some((point, index) => point.seq !== index + 1);
}

/**
 * Score de conduite de 0 à 100 : chaque épisode d'excès coûte 5 points, plus 0,5 point
 * par seconde (plafonné à 60 secondes). Un trajet trop court n'est pas évaluable.
 */
export function scoreTrip(episodes: readonly ExcessEpisode[]): number {
  const penalty = episodes.reduce((sum, e) => sum + 5 + 0.5 * Math.min(e.durationS, 60), 0);
  const score = Math.round(Math.max(0, 100 - penalty));
  return score;
}
