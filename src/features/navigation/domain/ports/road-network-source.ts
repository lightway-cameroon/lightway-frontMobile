import type { AppError, Result } from "@/shared/domain/result";
import type { RoadNetwork } from "../entities/road-network";

/** Source du réseau routier : simulé aujourd'hui, le service navigation ensuite. */
export interface RoadNetworkSource {
  load(): Promise<Result<RoadNetwork, AppError>>;
}
