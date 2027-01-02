/**
 * Palette de la navigation, inspirée de Google Maps : bleu d'itinéraire, bandeau de manœuvre
 * sombre, feuille blanche. La charte de l'application (orange) reste utilisée pour les
 * écrans hors navigation.
 */
/** Marge d'affichage au-dessus de la limite avant d'alerter le conducteur (km/h). Le score reste calculé par le serveur. */
export const EXCESS_MARGIN_KMH = 5;

export const NAV = {
  route: "#1A73E8",
  traveled: "#9AA0A6",
  banner: "#202124",
  bannerText: "#FFFFFF",
  sheet: "#FFFFFF",
  text: "#202124",
  muted: "#5F6368",
  divider: "#E8EAED",
  success: "#188038",
  danger: "#D93025",
  warning: "#F29900",
  limitRing: "#D93025",
  action: "#1A73E8",
  actionSoft: "#E8F0FE",
  shadow: "rgba(0,0,0,0.25)",
} as const;
