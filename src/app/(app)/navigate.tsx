import { Ionicons } from "@expo/vector-icons";
import { Redirect, Stack, router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { describeStep, formatDistance, formatDuration, NavigationMap, useNavigation, viewFromState } from "@/features/navigation";
import { EXCESS_MARGIN_KMH } from "@/features/navigation/domain/services/trip-analysis";
import { OFF_ROUTE_THRESHOLD_M } from "@/features/navigation/domain/services/navigation-progress";
import { BigButton } from "@/shared/ui/BigButton";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Guidage : carte qui suit le conducteur, manœuvre suivante, vitesse, limite et enregistrement. */
export default function NavigateScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { state, actions } = useNavigation();
  const [recenterKey, setRecenterKey] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const view = useMemo(() => viewFromState(state, recenterKey), [state, recenterKey]);

  if (state.status !== "navigating") return <Redirect href="/" />;

  const { progress, mode, route, speedKmh, limitKmh, fix, pointCount } = state;
  const next = progress.nextStep;
  const offRoute = progress.offRouteM > OFF_ROUTE_THRESHOLD_M;
  const overLimit = limitKmh !== null && speedKmh > limitKmh + EXCESS_MARGIN_KMH;
  const percent = route.lengthM > 0 ? Math.min(100, Math.round((progress.distanceTravelledM / route.lengthM) * 100)) : 0;

  function finish() {
    actions.stop();
    router.replace("/");
  }

  async function cancel() {
    setConfirmCancel(false);
    await actions.discardTrip();
    router.replace("/");
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: t("navigation.guidanceTitle") }} />
      <NavigationMap view={view} />

      <View style={styles.topLeft}>
        {mode === "simulated" ? (
          <View style={[styles.badge, { backgroundColor: theme.surface }]}>
            <Text style={[styles.badgeText, { color: theme.text }]}>{t("navigation.simulatedBadge")}</Text>
          </View>
        ) : null}
        <View style={[styles.badge, { backgroundColor: theme.surface }]}>
          <Text style={[styles.badgeText, { color: theme.text }]}>
            {t("navigation.accuracy", { value: fix.accuracyM !== null ? Math.round(fix.accuracyM) : "–" })}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("navigation.recenter")}
        onPress={() => setRecenterKey((k) => k + 1)}
        style={[styles.recenter, { backgroundColor: theme.surface }]}
      >
        <Ionicons name="locate" size={22} color={theme.primary} />
      </Pressable>

      <View style={[styles.banner, { backgroundColor: theme.primary }]}>
        <Ionicons name={progress.arrived ? "flag" : "navigate"} size={34} color={theme.onPrimary} />
        <View style={styles.bannerText}>
          {progress.arrived ? (
            <Text style={[styles.instruction, { color: theme.onPrimary }]}>{t("navigation.arrived")}</Text>
          ) : next ? (
            <>
              <Text style={[styles.distance, { color: theme.onPrimary }]}>
                {progress.distanceToNextM !== null ? formatDistance(progress.distanceToNextM) : ""}
              </Text>
              <Text style={[styles.instruction, { color: theme.onPrimary }]}>{describeStep(next, t)}</Text>
            </>
          ) : null}
        </View>
      </View>

      <View style={[styles.footer, { backgroundColor: theme.surface }]}>
        <View style={styles.speedRow}>
          <View style={styles.speedBox}>
            <Text style={[styles.speed, { color: overLimit ? theme.danger : theme.text }]}>{Math.round(speedKmh)}</Text>
            <Text style={[styles.unit, { color: theme.mutedText }]}>km/h</Text>
          </View>
          <View style={styles.speedBox}>
            <Text style={[styles.limit, { color: theme.text }]}>{limitKmh !== null ? limitKmh : "–"}</Text>
            <Text style={[styles.unit, { color: theme.mutedText }]}>{t("navigation.limit")}</Text>
          </View>
        </View>
        <Text style={[styles.summary, { color: theme.text }]}>
          {t("navigation.progress", { percent })} · {formatDistance(progress.remainingM)} · {formatDuration(progress.remainingS)}
        </Text>
        <Text style={[styles.meta, { color: theme.mutedText }]}>{t("navigation.points", { count: pointCount })}</Text>
        {overLimit ? <Text style={[styles.warning, { color: theme.danger }]}>{t("navigation.overLimit")}</Text> : null}
        {offRoute ? <Text style={[styles.warning, { color: theme.danger }]}>{t("navigation.offRoute")}</Text> : null}
        <BigButton label={progress.arrived ? t("navigation.finish") : t("navigation.stop")} onPress={finish} />
        {!progress.arrived ? (
          <BigButton variant="secondary" label={t("navigation.cancelTrip")} onPress={() => setConfirmCancel(true)} />
        ) : null}
      </View>

      <ConfirmDialog
        visible={confirmCancel}
        title={t("navigation.cancelTripTitle")}
        message={t("navigation.cancelTripMessage")}
        confirmLabel={t("navigation.cancelTripConfirm")}
        cancelLabel={t("common.back")}
        onConfirm={() => void cancel()}
        onCancel={() => setConfirmCancel(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topLeft: { position: "absolute", top: spacing.md, left: spacing.md, gap: spacing.xs, zIndex: 2 },
  badge: { borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, alignSelf: "flex-start" },
  badgeText: { fontSize: 12, fontWeight: "700" },
  recenter: { position: "absolute", right: spacing.md, bottom: 300, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", zIndex: 2 },
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  bannerText: { flex: 1, gap: spacing.xs },
  distance: { fontSize: 26, fontWeight: "800" },
  instruction: { fontSize: 18, fontWeight: "700" },
  footer: { padding: spacing.lg, gap: spacing.sm, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  speedRow: { flexDirection: "row", gap: spacing.lg },
  speedBox: { alignItems: "center" },
  speed: { fontSize: 40, fontWeight: "800" },
  limit: { fontSize: 28, fontWeight: "800" },
  unit: { fontSize: 12 },
  summary: { fontSize: 15, fontWeight: "700" },
  meta: { fontSize: 12 },
  warning: { fontSize: 14, fontWeight: "700" },
});
