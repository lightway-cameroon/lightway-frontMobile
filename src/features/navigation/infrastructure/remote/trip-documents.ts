/** Opérations GraphQL du service navigation, telles que définies dans la gateway. */
export const TRIP_DOCUMENTS = {
  myTrips: `query MyTrips {
    myTrips { tripId clientTripId status startedAt endedAt pointCount distanceM durationS }
  }`,
  trip: `query Trip($tripId: ID!) {
    trip(tripId: $tripId) {
      trip { tripId clientTripId status startedAt endedAt pointCount distanceM durationS }
      facts { type startedAt endedAt latitude longitude magnitude details }
      averageScore
    }
  }`,
  myTripPoints: `query MyTripPoints($tripId: ID!) {
    myTripPoints(tripId: $tripId, page: 0, size: 1000) {
      seq recordedAt latitude longitude speedKmh accuracyM headingDeg
    }
  }`,
  startTrip: `mutation StartTrip($clientTripId: ID!, $startedAt: String!) {
    startTrip(clientTripId: $clientTripId, startedAt: $startedAt) { tripId clientTripId status }
  }`,
  addTripPoints: `mutation AddTripPoints($tripId: ID!, $points: [TripPointInput!]!) {
    addTripPoints(tripId: $tripId, points: $points) { accepted duplicates rejected }
  }`,
  endTrip: `mutation EndTrip($tripId: ID!, $endedAt: String!) {
    endTrip(tripId: $tripId, endedAt: $endedAt) { status }
  }`,
  mySavedDestinations: `query MySavedDestinations {
    mySavedDestinations { destinationId label name address placeType latitude longitude addedAt }
  }`,
  saveDestination: `mutation SaveDestination($input: SaveDestinationInput!) {
    saveDestination(input: $input) { destinationId label name address placeType latitude longitude addedAt }
  }`,
  deleteSavedDestination: `mutation DeleteSavedDestination($destinationId: ID!) {
    deleteSavedDestination(destinationId: $destinationId)
  }`,
} as const;

export interface TripDto {
  tripId: string;
  clientTripId: string | null;
  status: "EN_COURS" | "TERMINE" | "ANNULE" | "INTERROMPU";
  startedAt: string;
  endedAt: string | null;
  pointCount: number;
  distanceM: number;
  durationS: number;
}

export interface TripFactDto {
  type: string | null;
  startedAt: string | null;
  endedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  magnitude: number | null;
  details: string | null;
}

export interface TripDetailDto {
  trip: TripDto;
  facts: TripFactDto[];
  averageScore: number | null;
}

export interface TripPointDto {
  seq: number;
  recordedAt: string;
  latitude: number;
  longitude: number;
  speedKmh: number | null;
  accuracyM: number | null;
  headingDeg: number | null;
}

export interface SavedDestinationDto {
  destinationId: string;
  label: string;
  name: string | null;
  address: string | null;
  placeType: string | null;
  latitude: number;
  longitude: number;
  addedAt: string;
}
