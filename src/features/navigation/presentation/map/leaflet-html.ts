import type { MapView } from "./map-view";

const LEAFLET_VERSION = "1.9.4";
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">les contributeurs d’OpenStreetMap</a>';

/** Sérialise une valeur pour l'insérer dans un <script> sans pouvoir le fermer. */
export function toScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Page Leaflet autonome. `window.applyScene(view)` met la carte à jour sans la recharger :
 * partie parcourue, itinéraire, marqueurs, position orientée selon le cap.
 */
export function buildLeafletHtml(initial: MapView): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css">
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
  body { font-family: sans-serif; background: #FFF6E9; }
  .heading { width: 26px; height: 26px; }
  .heading div { width: 0; height: 0; margin: 0 auto; border-left: 9px solid transparent; border-right: 9px solid transparent; border-bottom: 22px solid #E73F1E; filter: drop-shadow(0 0 2px #fff); }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js"></script>
<script>
(function () {
  var tileUrl = ${toScriptJson(TILE_URL)};
  var attribution = ${toScriptJson(ATTRIBUTION)};
  var initial = ${toScriptJson(initial)};
  var COLORS = { START: '#2E7D32', END: '#C62828', EXCESS: '#FB6C00', LIMIT: '#1565C0' };

  function ll(p) { return [p.latitude, p.longitude]; }

  var map = L.map('map').setView(ll(initial.center), initial.zoom);
  L.tileLayer(tileUrl, { maxZoom: 19, attribution: attribution }).addTo(map);
  var routeLayer = L.layerGroup().addTo(map);
  var traveledLayer = L.layerGroup().addTo(map);
  var markerLayer = L.layerGroup().addTo(map);
  var lastFit = null;
  var lastRecenter = 0;

  window.applyScene = function (v) {
    routeLayer.clearLayers(); traveledLayer.clearLayers(); markerLayer.clearLayers();
    if (v.route && v.route.length > 1) {
      L.polyline(v.route.map(ll), { color: '#8C6E5E', weight: 5, opacity: 0.7, dashArray: '8 8' }).addTo(routeLayer);
    }
    if (v.traveled && v.traveled.length > 1) {
      L.polyline(v.traveled.map(ll), { color: '#E73F1E', weight: 7, opacity: 0.95 }).addTo(traveledLayer);
    }
    (v.markers || []).forEach(function (m) {
      L.circleMarker(ll(m.position), { radius: 8, color: '#FFFFFF', weight: 3, fillColor: COLORS[m.kind], fillOpacity: 1 }).addTo(markerLayer);
    });
    if (v.destination) {
      L.circleMarker(ll(v.destination), { radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#2E7D32', fillOpacity: 1 }).addTo(markerLayer);
    }
    if (v.position) {
      if (v.heading !== null && v.heading !== undefined) {
        var icon = L.divIcon({ className: 'heading', iconSize: [26, 26], iconAnchor: [13, 13],
          html: '<div style="transform: rotate(' + v.heading + 'deg)"></div>' });
        L.marker(ll(v.position), { icon: icon }).addTo(markerLayer);
      } else {
        L.circleMarker(ll(v.position), { radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#E73F1E', fillOpacity: 1 }).addTo(markerLayer);
      }
    }
    var shape = (v.route && v.route.length > 1) ? v.route : (v.traveled && v.traveled.length > 1 ? v.traveled : null);
    if (shape && lastFit !== v.fitKey) {
      map.fitBounds(shape.map(ll), { padding: [40, 40] });
      lastFit = v.fitKey;
    } else if (v.follow && v.position && (v.recenterKey !== lastRecenter || true)) {
      map.setView(ll(v.position), v.zoom, { animate: false });
      lastRecenter = v.recenterKey;
    }
  };

  window.applyScene(initial);
})();
</script>
</body>
</html>`;
}
