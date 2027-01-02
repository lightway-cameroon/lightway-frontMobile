import { fromGraphQLFailure } from "@/core/errors/graphql-errors";
import type { GraphQLClient } from "@/core/network/graphql";
import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { Place } from "../../domain/entities/place";
import type { SavedDestination } from "../../domain/entities/saved-destination";
import type { DestinationRepository } from "../../domain/ports/destination-repository";
import { TRIP_DOCUMENTS, SavedDestinationDto } from "./trip-documents";

const toDestination = (dto: SavedDestinationDto): SavedDestination => ({
  id: dto.destinationId,
  name: dto.name ?? dto.label,
  address: dto.address ?? "",
  position: { latitude: dto.latitude, longitude: dto.longitude },
});

/** Destinations enregistrées, stockées sur le serveur. */
export function createGraphQLDestinationRepository(gql: GraphQLClient): DestinationRepository {
  return {
    async list(): Promise<Result<SavedDestination[], AppError>> {
      const r = await gql.execute<{ mySavedDestinations: SavedDestinationDto[] }>(TRIP_DOCUMENTS.mySavedDestinations, {}, true);
      return r.ok ? ok(r.value.mySavedDestinations.map(toDestination)) : err(fromGraphQLFailure(r.error));
    },

    async save(place: Place): Promise<Result<SavedDestination, AppError>> {
      const input = {
        label: place.name,
        name: place.name,
        address: place.address,
        placeType: null,
        latitude: place.position.latitude,
        longitude: place.position.longitude,
      };
      const r = await gql.execute<{ saveDestination: SavedDestinationDto }>(TRIP_DOCUMENTS.saveDestination, { input }, true);
      return r.ok ? ok(toDestination(r.value.saveDestination)) : err(fromGraphQLFailure(r.error));
    },

    async remove(destinationId): Promise<Result<void, AppError>> {
      const r = await gql.execute<{ deleteSavedDestination: boolean }>(TRIP_DOCUMENTS.deleteSavedDestination, { destinationId }, true);
      return r.ok ? ok(undefined) : err(fromGraphQLFailure(r.error));
    },
  };
}
