import type { TripStore } from "../domain/ports/trip-store";
import { createLazy } from "./lazy";

export const createLazyTripStore = (open: () => Promise<TripStore>): TripStore => createLazy(open);
