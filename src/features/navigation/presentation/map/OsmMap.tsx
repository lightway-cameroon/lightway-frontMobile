import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import type { MapScene } from "../../domain/entities/map-scene";
import { buildLeafletHtml } from "./leaflet-html";

/** Carte OpenStreetMap (Leaflet) affichée dans une WebView sur mobile. */
export function OsmMap({ scene }: { scene: MapScene }) {
  const html = useMemo(() => buildLeafletHtml(scene), [scene]);
  return (
    <WebView
      originWhitelist={["*"]}
      source={{ html }}
      javaScriptEnabled
      scrollEnabled={false}
      bounces={false}
      style={styles.map}
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
