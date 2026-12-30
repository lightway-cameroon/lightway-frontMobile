/**
 * Fréquence d'enregistrement selon la distance du trajet (backlog, section 2.5).
 * Distance connue : choisie au départ. Distance inconnue : on passe au palier
 * suivant quand la distance parcourue franchit 5, 50 et 150 km.
 */
export function recordingIntervalS(distanceM: number): number {
  if (distanceM < 5_000) return 1;
  if (distanceM < 50_000) return 2;
  if (distanceM < 150_000) return 3;
  return 5;
}
