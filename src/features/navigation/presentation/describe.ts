import type { TFunction } from "i18next";
import type { RouteStep } from "../domain/entities/route";
import type { TripStatus, Evaluation } from "../domain/entities/trip";

/** Distance lisible : mètres arrondis à 10 m, puis kilomètres. */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

/** Durée lisible en minutes (au moins 1 min). */
export function formatDuration(seconds: number): string {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

/** Texte d'une manœuvre, dans la langue de l'application. */
export function describeStep(step: RouteStep, t: TFunction): string {
  return t(`navigation.step.${step.kind}`, { road: step.roadName });
}

/** Libellé d'un trajet selon son état (backlog H-8 : « à envoyer », « en attente », etc.). */
export function tripStatusLabel(status: TripStatus, evaluation: Evaluation | null, t: TFunction): string {
  if (status === "A_ENVOYER") return t("trips.status.toSend");
  if (status === "ENVOI") return t("trips.status.sending");
  if (status === "EN_COURS") return t("trips.status.inProgress");
  if (status === "ANNULE") return t("trips.status.cancelled");
  if (evaluation === "INCOMPLET") return t("trips.status.incomplete");
  if (evaluation === "NON_EVALUABLE") return t("trips.status.notEvaluable");
  return t("trips.status.synced");
}
