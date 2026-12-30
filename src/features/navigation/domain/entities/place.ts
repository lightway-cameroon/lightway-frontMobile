import type { GeoPoint } from "./geo";

/** Un lieu recherché par le conducteur. */
export interface Place {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly position: GeoPoint;
}
