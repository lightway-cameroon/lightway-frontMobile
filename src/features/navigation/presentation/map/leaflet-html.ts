import type { MapScene } from "../../domain/entities/map-scene";
import { PROVENANCE_STYLE } from "./provenance-style";

const LEAFLET_VERSION = "1.9.4";
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">les contributeurs d’OpenStreetMap</a>';

/** Sérialise une valeur pour l'insérer dans un <script> sans pouvoir le fermer. */
function toScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Page HTML autonome qui affiche la carte avec Leaflet et les tuiles OpenStreetMap.
 * Utilisée par la WebView (mobile) et par l'iframe (web).
 */
export function buildLeafletHtml(scene: MapScene): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css">
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
  body { font-family: sans-serif; background: #FFF6E9; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js"></script>
<script>
(function () {
  var scene = ${toScriptJson(scene)};
  var styles = ${toScriptJson(PROVENANCE_STYLE)};
  var tileUrl = ${toScriptJson(TILE_URL)};
  var attribution = ${toScriptJson(ATTRIBUTION)};

  var map = L.map('map');
  L.tileLayer(tileUrl, { maxZoom: 19, attribution: attribution }).addTo(map);

  var bounds = [];
  scene.segments.forEach(function (segment) {
    var style = styles[segment.provenance];
    var latlngs = segment.points.map(function (p) { return [p.latitude, p.longitude]; });
    latlngs.forEach(function (ll) { bounds.push(ll); });
    L.polyline(latlngs, {
      color: style.color,
      weight: 6,
      opacity: 0.9,
      dashArray: style.dashArray || null
    }).addTo(map);
  });

  L.circleMarker([scene.position.latitude, scene.position.longitude], {
    radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#E73F1E', fillOpacity: 1
  }).addTo(map);

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [30, 30] });
  } else {
    map.setView([scene.center.latitude, scene.center.longitude], scene.zoom);
  }
})();
</script>
</body>
</html>`;
}
