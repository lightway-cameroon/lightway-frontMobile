import { config } from "@/core/config/env";
import { createGraphQLClient } from "@/core/network/graphql";
import { createHttpClient } from "@/core/network/http-client";
import { createIdentityModule, IdentityModule } from "@/features/identity";
import { createGraphQLAuthGateway } from "@/features/identity/infrastructure/api/graphql-auth-gateway";
import { createGraphQLConsentRepository } from "@/features/identity/infrastructure/api/graphql-consent-repository";
import { createGraphQLProfileRepository } from "@/features/identity/infrastructure/api/graphql-profile-repository";
import { secureSessionStore } from "@/features/identity/infrastructure/storage/secure-session-store";
import { createNavigationModule, NavigationModule } from "@/features/navigation";
import { createExpoPositionSource } from "@/features/navigation/infrastructure/device/expo-position-source";
import { createSimulatedPlaceCatalog } from "@/features/navigation/infrastructure/simulated/simulated-place-catalog";
import { createSimulatedRoadNetworkSource } from "@/features/navigation/infrastructure/simulated/simulated-road-network-source";
import { createSimulatedTripsApi } from "@/features/navigation/infrastructure/simulated/simulated-trips-api";
import { createLazyTripStore } from "@/features/navigation/infrastructure/lazy-trip-store";
import { createSqliteTripStore } from "@/features/navigation/infrastructure/sqlite/sqlite-trip-store";
import { buildSimulatedRoadNetwork, SIMULATED_CENTER } from "@/features/navigation/infrastructure/simulated/simulated-network-data";

export interface AppContainer {
  readonly identity: IdentityModule;
  readonly navigation: NavigationModule;
}

let container: AppContainer | null = null;

/**
 * Racine de composition : seul endroit qui connaît les implémentations concrètes.
 * Idempotent : appelé par app/_layout.tsx et, plus tard, par les tâches d'arrière-plan.
 */
export function bootstrap(): AppContainer {
  if (container) return container;

  // Le module identité n'existe pas encore quand le client HTTP est créé :
  // les jetons sont lus à la demande, une fois la session construite.
  let identity: IdentityModule | undefined;

  const http = createHttpClient({
    baseUrl: config.apiUrl,
    tokens: {
      current: () => identity?.session.accessToken() ?? null,
      refresh: () => identity?.session.refresh() ?? Promise.resolve(null),
    },
  });

  const gql = createGraphQLClient(http);

  identity = createIdentityModule({
    auth: createGraphQLAuthGateway(gql),
    profiles: createGraphQLProfileRepository(gql),
    consents: createGraphQLConsentRepository(gql),
    store: secureSessionStore,
    consentTextVersion: config.consentTextVersion,
  });

  // Navigation : lieux, réseau et service de trajets simulés ; position réelle ; stockage SQLite.
  const network = buildSimulatedRoadNetwork();
  const navigation = createNavigationModule({
    places: createSimulatedPlaceCatalog(),
    network: createSimulatedRoadNetworkSource(),
    positions: createExpoPositionSource(),
    fallbackOrigin: SIMULATED_CENTER,
    store: createLazyTripStore(createSqliteTripStore),
    api: createSimulatedTripsApi(network),
  });

  container = { identity, navigation };
  return container;
}
