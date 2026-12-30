import { useMemo } from "react";
import type { MapScene } from "../../domain/entities/map-scene";
import { buildLeafletHtml } from "./leaflet-html";

/** Carte OpenStreetMap sur le web : la même page Leaflet, dans un iframe. */
export function OsmMap({ scene }: { scene: MapScene }) {
  const html = useMemo(() => buildLeafletHtml(scene), [scene]);
  return <iframe title="Carte OpenStreetMap" srcDoc={html} style={{ width: "100%", height: "100%", border: "0" }} />;
}
