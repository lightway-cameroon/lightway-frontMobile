import { Ionicons } from "@expo/vector-icons";
import { Redirect, Stack, router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BottomSheet, describeStep, formatDistance, formatDuration, NAV, NavigationMap, useNavigation, useNavigationModule, viewFromState } from "@/features/navigation";
import { Notice } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

const SHEET_COLLAPSED = 250;
const SHEET_EXPANDED = 460;

const arrivalTime = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Aperçu de l'itinéraire : carte, résumé dans une feuille inférieure, manœuvres en détail. */
export default function RouteScreen() {
  const { t } = useTranslation();
  const { state, actions } = useNavigation();
  const { destinations } = useNavigationModule();
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [saved, setSaved] = useState(false);
  const view = useMemo(() => viewFromState(state), [state]);

  if (state.status === "navigating") return <Redirect href="/navigate" />;
  if (state.status !== "preview") return <Redirect href="/" />;

  const { route, originIsFallback } = state;

  async function start(mode: "gps" | "simulated") {
    setStarting(true);
    setError(null);
    const result = await actions.start(mode);
    setStarting(false);
    if (result.ok) router.replace("/navigate");
    else setError(t(`errors.${result.error.code}`));
  }

  async function saveDestination() {
    const result = await destinations.save(route.destination);
    if (result.ok) setSaved(true);
    else setError(t(`errors.${result.error.code}`));
  }

  function close() {
    actions.cancelPreview();
    router.back();
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <NavigationMap view={view} />

      <Pressable accessibilityRole="button" accessibilityLabel={t("navigation.cancel")} onPress={close} style={styles.close}>
        <Ionicons name="close" size={22} color={NAV.text} />
      </Pressable>

      <BottomSheet collapsedHeight={SHEET_COLLAPSED} expandedHeight={SHEET_EXPANDED}>
        {(expanded) => (
          <View style={styles.content}>
            <View style={styles.summary}>
              <View>
                <Text style={styles.duration}>{formatDuration(route.durationS)}</Text>
                <Text style={styles.meta}>
                  {formatDistance(route.lengthM)} · {t("navigation.eta")} {arrivalTime(route.durationS)}
                </Text>
              </View>
              <Text style={styles.destination} numberOfLines={2}>{route.destination.name}</Text>
            </View>

            {originIsFallback ? <Notice>{t("navigation.originFallback")}</Notice> : null}
            {error ? <Notice>{error}</Notice> : null}
            {saved ? <Notice tone="success">{t("destinations.saved")}</Notice> : null}

            <Pressable accessibilityRole="button" disabled={starting} onPress={() => void start("gps")} style={styles.primary}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" />
              <Text style={styles.primaryText}>{t("navigation.start")}</Text>
            </Pressable>

            <View style={styles.row}>
              <Pressable accessibilityRole="button" disabled={starting} onPress={() => void start("simulated")} style={styles.secondary}>
                <Ionicons name="play" size={16} color={NAV.action} />
                <Text style={styles.secondaryText}>{t("navigation.simulate")}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={starting || saved} onPress={() => void saveDestination()} style={styles.secondary}>
                <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={16} color={NAV.action} />
                <Text style={styles.secondaryText}>{t("destinations.save")}</Text>
              </Pressable>
            </View>

            {expanded ? (
              <ScrollView style={styles.steps} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
                {route.steps.map((step, index) => (
                  <View key={`${index}-${step.pointIndex}`} style={styles.stepRow}>
                    <View style={styles.stepDot} />
                    <Text style={styles.stepText}>{describeStep(step, t)}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : null}
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F1F3F4" },
  close: {
    position: "absolute",
    top: spacing.xl,
    left: spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: NAV.sheet,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  content: { flex: 1, gap: 12, paddingTop: 6 },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  duration: { fontSize: 32, fontWeight: "800", color: NAV.success },
  meta: { fontSize: 14, color: NAV.muted, fontWeight: "600" },
  destination: { flex: 1, textAlign: "right", fontSize: 15, fontWeight: "700", color: NAV.text },
  primary: {
    height: 52,
    borderRadius: 26,
    backgroundColor: NAV.action,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10 },
  secondary: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: NAV.actionSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryText: { color: NAV.action, fontSize: 14, fontWeight: "700" },
  steps: { flex: 1, borderTopWidth: 1, borderTopColor: NAV.divider, paddingTop: 10 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: NAV.route },
  stepText: { flex: 1, fontSize: 15, color: NAV.text, lineHeight: 20 },
});
