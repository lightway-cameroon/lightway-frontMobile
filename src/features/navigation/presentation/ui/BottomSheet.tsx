import { ReactNode, useEffect, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, View } from "react-native";
import { NAV } from "./navigation-style";

interface BottomSheetProps {
  readonly collapsedHeight: number;
  readonly expandedHeight: number;
  /** Reçoit l'état « déployée » pour afficher le détail seulement quand elle est ouverte. */
  readonly children: (expanded: boolean) => ReactNode;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Feuille inférieure à deux hauteurs : on la fait glisser par sa poignée, ou on la
 * déploie d'un appui. Le contenu reste au premier plan, la carte derrière.
 */
export function BottomSheet({ collapsedHeight, expandedHeight, children }: BottomSheetProps) {
  // Valeurs mutables créées une seule fois : elles ne sont jamais lues pendant le rendu.
  const [height] = useState(() => new Animated.Value(collapsedHeight));
  const [track] = useState(() => ({ current: collapsedHeight, start: collapsedHeight }));
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const id = height.addListener(({ value }) => {
      track.current = value;
    });
    return () => height.removeListener(id);
  }, [height, track]);

  const snapTo = (toExpanded: boolean) => {
    setExpanded(toExpanded);
    Animated.spring(height, {
      toValue: toExpanded ? expandedHeight : collapsedHeight,
      useNativeDriver: false,
      friction: 9,
      tension: 60,
    }).start();
  };

  // Gestionnaire de glissement, créé une fois : il lit les valeurs courantes via `track`.
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        track.start = track.current;
      },
      onPanResponderMove: (_, g) => {
        height.setValue(clamp(track.start - g.dy, collapsedHeight, expandedHeight));
      },
      onPanResponderRelease: (_, g) => {
        const target = track.start - g.dy;
        const midpoint = (collapsedHeight + expandedHeight) / 2;
        if (g.vy < -0.5) snapTo(true);
        else if (g.vy > 0.5) snapTo(false);
        else snapTo(target > midpoint);
      },
    }),
  );

  return (
    <Animated.View style={[styles.sheet, { height }]}>
      <View {...pan.panHandlers} style={styles.handleArea}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? "Réduire" : "Agrandir"}
          onPress={() => snapTo(!expanded)}
          hitSlop={12}
          style={styles.handleHit}
        >
          <View style={styles.handle} />
        </Pressable>
      </View>
      <View style={styles.content}>{children(expanded)}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: NAV.sheet,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 14,
  },
  handleArea: { alignItems: "center", paddingTop: 6 },
  handleHit: { paddingVertical: 4, paddingHorizontal: 24 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: NAV.divider },
  content: { flex: 1, paddingHorizontal: 18, paddingBottom: 18 },
});
