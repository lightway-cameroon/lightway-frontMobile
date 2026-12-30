import { useCallback, useEffect, useRef, useState } from "react";
import { buildLeafletHtml } from "./leaflet-html";
import type { MapView } from "./map-view";

type SceneWindow = Window & { applyScene?: (view: MapView) => void };

/** Carte Leaflet dans un iframe (web) : même page, mise à jour par appel direct. */
export function NavigationMap({ view }: { view: MapView }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [html] = useState(() => buildLeafletHtml(view));

  const apply = useCallback(() => {
    const frameWindow = frameRef.current?.contentWindow as SceneWindow | null | undefined;
    frameWindow?.applyScene?.(view);
  }, [view]);

  useEffect(() => {
    apply();
  }, [apply]);

  return (
    <iframe
      ref={frameRef}
      title="Carte OpenStreetMap"
      srcDoc={html}
      onLoad={apply}
      style={{ width: "100%", height: "100%", border: "0" }}
    />
  );
}
