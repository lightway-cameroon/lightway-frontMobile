import type { AppError, Result } from "@/shared/domain/result";
import type { PositionFix } from "../entities/fix";

/** Position du téléphone : GPS réel sur l'appareil. */
export interface PositionSource {
  current(): Promise<Result<PositionFix, AppError>>;
  /** Abonne le callback aux mesures ; renvoie la fonction d'arrêt. */
  watch(onFix: (fix: PositionFix) => void): Promise<Result<() => void, AppError>>;
}
