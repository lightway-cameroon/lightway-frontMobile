/** Configuration lue à la compilation (variables EXPO_PUBLIC_*). */
export const config = {
  /** Gateway du backend : GraphQL sur /graphql (port 4000 par défaut). */
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000",
  /** Service navigation : REST pour la recherche de lieux et les limites de vitesse (port 8083 par défaut). */
  navigationUrl: process.env.EXPO_PUBLIC_NAVIGATION_URL ?? "http://localhost:8083",
  /** Phase de réalisation activée (cahier, §3.3 et tableau des cas). */
  phase: Number(process.env.EXPO_PUBLIC_PHASE ?? 1) as 1 | 2 | 3,
  /**
   * Fonctionnalités. Le score est calculé par le serveur et affiché comme auparavant.
   * Le calcul local et sa transmission au serveur feront l'objet d'une décision ultérieure.
   */
  features: { scoring: true },
  /** Version du texte de consentement affiché à l'utilisateur. */
  consentTextVersion: "2026-11-01",
} as const;

export const isPhaseEnabled = (phase: 1 | 2 | 3): boolean => phase <= config.phase;
