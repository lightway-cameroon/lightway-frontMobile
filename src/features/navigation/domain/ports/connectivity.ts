/** État de la connexion : le téléphone a-t-il accès à Internet ? */
export interface Connectivity {
  isOnline(): boolean;
  /** Prévient à chaque changement d\'état. Renvoie la fonction de désabonnement. */
  subscribe(listener: (online: boolean) => void): () => void;
}
