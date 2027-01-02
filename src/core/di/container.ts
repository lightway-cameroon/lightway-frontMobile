import { config } from "@/core/config/env";
import { createGraphQLClient } from "@/core/network/graphql";
import { createHttpClient } from "@/core/network/http-client";
import type { TokenSource } from "@/core/network/http-client";
import { createIdentityModule, IdentityModule } from "@/features/identity";
import { createGraphQLAuthGateway } from "@/features/identity/infrastructure/api/graphql-auth-gateway";
import { createGraphQLConsentRepository } from "@/features/identity/infrastructure/api/graphql-consent-repository";
import { createGraphQLProfileRepository } from "@/features/identity/infrastructure/api/graphql-profile-repository";
import { secureSessionStore } from "@/features/identity/infrastructure/storage/secure-session-store";
import { createNavigationModule, NavigationModule } from "@/features/navigation";
import { createExpoPositionSource } from "@/features/navigation/infrastructure/device/expo-position-source";
import { createNetInfoConnectivity } from "@/features/navigation/infrastructure/device/netinfo-connectivity";
import { createLazyTripStore } from "@/features/navigation/infrastructure/lazy-trip-store";
import { createLazy } from "@/features/navigation/infrastructure/lazy";
import { createSqliteLocalCache } from "@/features/navigation/infrastructure/sqlite/sqlite-local-cache";
import { createGraphQLDestinationRepository } from "@/features/navigation/infrastructure/remote/graphql-destination-repository";
import { createGraphQLTripsApi } from "@/features/navigation/infrastructure/remote/graphql-trips-api";
import { createRestPlaceCatalog } from "@/features/navigation/infrastructure/remote/rest-place-catalog";
import { createRestSpeedLimitSource } from "@/features/navigation/infrastructure/remote/rest-speed-limit-source";
import { createSqliteTripStore } from "@/features/navigation/infrastructure/sqlite/sqlite-trip-store";
import { createSimulatedRoadNetworkSource } from "@/features/navigation/infrastructure/simulated/simulated-road-network-source";
import { SIMULATED_CENTER } from "@/features/navigation/infrastructure/simulated/simulated-network-data";

export interface AppContainer {
  readonly identity: IdentityModule;
  readonly navigation: NavigationModule;
}

let container: AppContainer | null = null;

/**
 * Racine de composition : seul endroit qui connaît les implémentations concrètes.
 * Idempotent : appelé une seule fois par app/_layout.tsx.
 */
export function bootstrap(): AppContainer {
  if (container) return container;

  // Les deux clients partagent la session : les jetons sont lus à la demande,
  // une fois le module identité construit.
  let identity: IdentityModule | undefined;
  const tokens: TokenSource = {
    current: () => identity?.session.accessToken() ?? null,
    refresh: () => identity?.session.refresh() ?? Promise.resolve(null),
  };

  // Gateway : identité, profil, consentements, trajets et destinations (GraphQL).
  const http = createHttpClient({ baseUrl: config.apiUrl, tokens });
  const gql = createGraphQLClient(http);

  identity = createIdentityModule({
    auth: createGraphQLAuthGateway(gql),
    profiles: createGraphQLProfileRepository(gql),
    consents: createGraphQLConsentRepository(gql),
    store: secureSessionStore,
    consentTextVersion: config.consentTextVersion,
  });

  // Service navigation : recherche de lieux et limites de vitesse (REST).
  const navigationHttp = createHttpClient({ baseUrl: config.navigationUrl, tokens });

  // Calcul d'itinéraire : réseau simulé, car aucun endpoint de routage n'existe côté serveur.
  const navigation = createNavigationModule({
    places: createRestPlaceCatalog(navigationHttp),
    network: createSimulatedRoadNetworkSource(),
    positions: createExpoPositionSource(),
    fallbackOrigin: SIMULATED_CENTER,
    store: createLazyTripStore(createSqliteTripStore),
    cache: createLazy(createSqliteLocalCache),
    api: createGraphQLTripsApi(gql),
    destinationRepository: createGraphQLDestinationRepository(gql),
    speedLimits: createRestSpeedLimitSource(navigationHttp),
    connectivity: createNetInfoConnectivity(),
    scoring: config.features.scoring,
  });

  container = { identity, navigation };
  return container;
}
