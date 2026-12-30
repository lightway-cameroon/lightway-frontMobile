import { ComponentRef, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { buildLeafletHtml, toScriptJson } from "./leaflet-html";
import type { MapView } from "./map-view";

/** Carte Leaflet dans une WebView (mobile). Les mises à jour sont injectées sans recharger la page. */
export function NavigationMap({ view }: { view: MapView }) {
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const loadedRef = useRef(false);
  const viewRef = useRef(view);
  const [html] = useState(() => buildLeafletHtml(view));

  const push = (next: MapView) => {
    webRef.current?.injectJavaScript(`window.applyScene && window.applyScene(${toScriptJson(next)}); true;`);
  };

  useEffect(() => {
    viewRef.current = view;
    if (loadedRef.current) push(view);
  }, [view]);

  return (
    <WebView
      ref={webRef}
      originWhitelist={["*"]}
      source={{ html }}
      javaScriptEnabled
      scrollEnabled={false}
      bounces={false}
      style={styles.map}
      onLoadEnd={() => {
        loadedRef.current = true;
        push(viewRef.current);
      }}
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
