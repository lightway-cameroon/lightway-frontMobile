import type { MapView } from "./map-view";

const LEAFLET_VERSION = "1.9.4";
/** Fond de carte clair (style proche de Google Maps) : les routes restent lisibles. */
const TILE_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const TILE_SUBDOMAINS = "abcd";
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>';

/** Sérialise une valeur pour l'insérer dans un <script> sans pouvoir le fermer. */
export function toScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Page Leaflet autonome. `window.applyScene(view)` met la carte à jour sans la recharger.
 * Style : tracé bleu avec liseré blanc, partie parcourue en gris, épingle de destination,
 * position en point bleu avec cercle de précision et flèche de cap.
 */
export function buildLeafletHtml(initial: MapView): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css">
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #F1F3F4; }
  .leaflet-control-attribution { font-size: 9px; background: rgba(255,255,255,0.7) !important; }
  .dot { position: relative; width: 22px; height: 22px; }
  .dot .halo { position: absolute; inset: -6px; border-radius: 50%; background: rgba(26,115,232,0.18); }
  .dot .core { position: absolute; inset: 3px; border-radius: 50%; background: #1A73E8; border: 3px solid #FFFFFF; box-shadow: 0 1px 4px rgba(0,0,0,0.35); }
  .arrow { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; }
  .arrow .halo { position: absolute; width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.95); box-shadow: 0 1px 6px rgba(0,0,0,0.35); }
  .arrow svg { position: relative; }
  .pin { width: 34px; height: 44px; }
  .limit { width: 26px; height: 26px; border-radius: 50%; background: #FFFFFF; border: 3px solid #D93025; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font: 800 10px sans-serif; color: #202124; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
  .excess { width: 18px; height: 18px; border-radius: 50%; background: #FB6C00; border: 2px solid #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.35); }
  .edge { width: 14px; height: 14px; border-radius: 50%; border: 3px solid #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.35); }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js"></script>
<script>
(function () {
  var tileUrl = ${toScriptJson(TILE_URL)};
  var subdomains = ${toScriptJson(TILE_SUBDOMAINS)};
  var attribution = ${toScriptJson(ATTRIBUTION)};
  var initial = ${toScriptJson(initial)};

  function ll(p) { return [p.latitude, p.longitude]; }

  var map = L.map('map', { zoomControl: false }).setView(ll(initial.center), initial.zoom);
  L.tileLayer(tileUrl, { maxZoom: 19, subdomains: subdomains, attribution: attribution }).addTo(map);
  var accuracyLayer = L.layerGroup().addTo(map);
  var routeLayer = L.layerGroup().addTo(map);
  var traveledLayer = L.layerGroup().addTo(map);
  var markerLayer = L.layerGroup().addTo(map);
  var lastFit = null;
  var lastRecenter = 0;

  window.applyScene = function (v) {
    accuracyLayer.clearLayers(); routeLayer.clearLayers(); traveledLayer.clearLayers(); markerLayer.clearLayers();

    // Itinéraire prévu : liseré blanc puis tracé bleu, comme un itinéraire de navigation.
    if (v.route && v.route.length > 1) {
      var shape = v.route.map(ll);
      L.polyline(shape, { color: '#FFFFFF', weight: 12, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayer);
      L.polyline(shape, { color: '#1A73E8', weight: 7, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayer);
    }
    // Partie déjà parcourue : gris, sans liseré.
    if (v.traveled && v.traveled.length > 1) {
      L.polyline(v.traveled.map(ll), { color: '#9AA0A6', weight: 6, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(traveledLayer);
    }

    // Marqueurs de trajet : départ, arrivée, excès, limites.
    (v.markers || []).forEach(function (m) {
      var icon;
      if (m.kind === 'EXCESS') icon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="excess"></div>' });
      else if (m.kind === 'LIMIT') icon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="edge" style="background:#1565C0"></div>' });
      else icon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9],
        html: '<div class="edge" style="background:' + (m.kind === 'END' ? '#D93025' : '#1A73E8') + '"></div>' });
      L.marker(ll(m.position), { icon: icon, interactive: false }).addTo(markerLayer);
    });

    // Destination : épingle rouge, style Google Maps.
    if (v.destination) {
      var pin = L.divIcon({ className: '', iconSize: [34, 44], iconAnchor: [17, 42],
        html: '<svg class="pin" viewBox="0 0 34 44"><path d="M17 1C8.2 1 1 8.2 1 17c0 11.8 16 26 16 26s16-14.2 16-26C33 8.2 25.8 1 17 1z" fill="#EA4335" stroke="#FFFFFF" stroke-width="2"/><circle cx="17" cy="17" r="6" fill="#FFFFFF"/></svg>' });
      L.marker(ll(v.destination), { icon: pin, interactive: false }).addTo(markerLayer);
    }

    // Position : précision en cercle, puis point bleu ou flèche orientée selon le cap.
    if (v.position) {
      if (v.accuracyM && v.accuracyM > 0) {
        L.circle(ll(v.position), { radius: v.accuracyM, color: '#1A73E8', weight: 1, opacity: 0.35, fillColor: '#1A73E8', fillOpacity: 0.12 }).addTo(accuracyLayer);
      }
      if (v.heading !== null && v.heading !== undefined) {
        var arrow = L.divIcon({ className: '', iconSize: [44, 44], iconAnchor: [22, 22],
          html: '<div class="arrow"><div class="halo"></div><svg width="26" height="26" viewBox="0 0 24 24" style="transform: rotate(' + v.heading + 'deg)"><path d="M12 2 L21 21 L12 17 L3 21 Z" fill="#1A73E8" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/></svg></div>' });
        L.marker(ll(v.position), { icon: arrow, interactive: false, zIndexOffset: 1000 }).addTo(markerLayer);
      } else {
        var dot = L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="dot"><div class="halo"></div><div class="core"></div></div>' });
        L.marker(ll(v.position), { icon: dot, interactive: false, zIndexOffset: 1000 }).addTo(markerLayer);
      }
    }

    // Cadrage : sur l'itinéraire ou la trace au premier affichage, puis suivi de la position.
    var frame = (v.route && v.route.length > 1) ? v.route : (v.traveled && v.traveled.length > 1 ? v.traveled : null);
    if (frame && lastFit !== v.fitKey) {
      map.fitBounds(frame.map(ll), { padding: [60, 60] });
      lastFit = v.fitKey;
    } else if (v.follow && v.position) {
      map.setView(ll(v.position), v.zoom, { animate: true });
      lastRecenter = v.recenterKey;
    }
  };

  window.applyScene(initial);
})();
</script>
</body>
</html>`;
}
