import { ok } from "@/shared/domain/result";
import type { RoadNetworkSource } from "../../domain/ports/road-network-source";
import { buildSimulatedRoadNetwork } from "./simulated-network-data";

export function createSimulatedRoadNetworkSource(): RoadNetworkSource {
  // Le réseau est construit une seule fois, puis partagé.
  const network = buildSimulatedRoadNetwork();
  return {
    async load() {
      return ok(network);
    },
  };
}
