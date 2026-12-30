import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OsmMap, ProvenanceLegend, useHomeMapScene } from "@/features/navigation";
import { Notice } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Accueil : carte OpenStreetMap plein écran (données simulées pour l'instant). */
export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const map = useHomeMapScene();

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      {map.status === "ready" ? <OsmMap scene={map.scene} /> : null}

      {map.status === "loading" ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : null}

      {map.status === "error" ? (
        <View style={styles.center}>
          <Notice>{t(`errors.${map.code}`)}</Notice>
        </View>
      ) : null}

      {map.status === "ready" && map.scene.isSimulated ? (
        <View style={[styles.badge, { top: insets.top + spacing.sm, backgroundColor: theme.surface }]}>
          <Text style={[styles.badgeText, { color: theme.text }]}>{t("navigation.simulatedBadge")}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("home.settings")}
        onPress={() => router.push("/settings")}
        style={[styles.settings, { top: insets.top + spacing.sm, backgroundColor: theme.surface }]}
      >
        <Ionicons name="settings-outline" size={22} color={theme.primary} />
      </Pressable>

      {map.status === "ready" ? (
        <View style={[styles.legend, { bottom: insets.bottom + spacing.md }]}>
          <ProvenanceLegend />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  settings: {
    position: "absolute",
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  badge: {
    position: "absolute",
    left: spacing.md,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    zIndex: 2,
  },
  badgeText: { fontSize: 12, fontWeight: "700" },
  legend: { position: "absolute", left: spacing.md, zIndex: 2 },
});
