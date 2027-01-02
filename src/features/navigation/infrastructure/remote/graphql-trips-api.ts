import { fromGraphQLFailure } from "@/core/errors/graphql-errors";
import type { GraphQLClient } from "@/core/network/graphql";
import { err, ok } from "@/shared/domain/result";
import type { AppError, Result } from "@/shared/domain/result";
import type { TripFact, TripPoint } from "../../domain/entities/trip";
import type { CreatedTrip, PointsResult, ServerTrip, TripEvaluation, TripsApi } from "../../domain/ports/trips-api";
import { TRIP_DOCUMENTS, TripDetailDto, TripFactDto, TripPointDto } from "./trip-documents";

/** Fait du serveur, traduit en fait d'affichage (les types exacts sont ceux du serveur). */
const toFact = (dto: TripFactDto): TripFact => {
  const type = (dto.type ?? "").toUpperCase();
  return {
    kind: type.includes("LIMIT") ? "LIMIT_CHANGE" : "EXCESS",
    position: { latitude: dto.latitude ?? 0, longitude: dto.longitude ?? 0 },
    label: dto.details ?? dto.type ?? "",
  };
};

const toTripPoint = (dto: TripPointDto): TripPoint => ({
  seq: dto.seq,
  recordedAt: dto.recordedAt,
  latitude: dto.latitude,
  longitude: dto.longitude,
  speedKmh: dto.speedKmh ?? 0,
  accuracyM: dto.accuracyM,
  headingDeg: dto.headingDeg,
});

/** Opérations du service navigation via la gateway GraphQL. Le score est calculé par le serveur. */
export function createGraphQLTripsApi(gql: GraphQLClient): TripsApi {
  return {
    async createTrip({ clientTripId, startedAt }): Promise<Result<CreatedTrip, AppError>> {
      const r = await gql.execute<{ startTrip: { tripId: string } }>(TRIP_DOCUMENTS.startTrip, { clientTripId, startedAt }, true);
      return r.ok ? ok({ tripId: r.value.startTrip.tripId }) : err(fromGraphQLFailure(r.error));
    },

    async sendPoints(tripId, points): Promise<Result<PointsResult, AppError>> {
      const input = points.map((p) => ({
        seq: p.seq,
        recordedAt: p.recordedAt,
        latitude: p.latitude,
        longitude: p.longitude,
        speedKmh: p.speedKmh,
        accuracyM: p.accuracyM,
        headingDeg: p.headingDeg,
      }));
      const r = await gql.execute<{ addTripPoints: PointsResult }>(TRIP_DOCUMENTS.addTripPoints, { tripId, points: input }, true);
      return r.ok ? ok(r.value.addTripPoints) : err(fromGraphQLFailure(r.error));
    },

    async endTrip(tripId, endedAt) {
      const r = await gql.execute<{ endTrip: { status: string } }>(TRIP_DOCUMENTS.endTrip, { tripId, endedAt }, true);
      return r.ok ? ok(r.value.endTrip) : err(fromGraphQLFailure(r.error));
    },

    async getEvaluation(tripId): Promise<Result<TripEvaluation, AppError>> {
      const r = await gql.execute<{ trip: TripDetailDto }>(TRIP_DOCUMENTS.trip, { tripId }, true);
      if (!r.ok) return err(fromGraphQLFailure(r.error));
      const facts = r.value.trip.facts.map(toFact);
      const score = r.value.trip.averageScore === null ? null : Math.round(r.value.trip.averageScore);
      return ok({
        score,
        evaluation: score === null ? null : "EVALUE",
        excessCount: facts.filter((f) => f.kind === "EXCESS").length,
        facts,
      });
    },

    async myTrips(): Promise<Result<ServerTrip[], AppError>> {
      const r = await gql.execute<{ myTrips: ServerTrip[] }>(TRIP_DOCUMENTS.myTrips, {}, true);
      return r.ok ? ok(r.value.myTrips) : err(fromGraphQLFailure(r.error));
    },

    async myPoints(tripId): Promise<Result<TripPoint[], AppError>> {
      const r = await gql.execute<{ myTripPoints: TripPointDto[] }>(TRIP_DOCUMENTS.myTripPoints, { tripId }, true);
      return r.ok ? ok(r.value.myTripPoints.map(toTripPoint)) : err(fromGraphQLFailure(r.error));
    },
  };
}
