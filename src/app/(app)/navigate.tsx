import { Ionicons } from "@expo/vector-icons";
import { Redirect, Stack, router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet, describeStep, formatDistance, formatDuration, ManeuverCard, NAV, NavigationMap, useNavigation, viewFromState } from "@/features/navigation";
import { EXCESS_MARGIN_KMH } from "@/features/navigation/presentation/ui/navigation-style";
import { OFF_ROUTE_THRESHOLD_M } from "@/features/navigation/domain/services/navigation-progress";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { spacing } from "@/shared/ui/theme";

const SHEET_COLLAPSED = 200;
const SHEET_EXPANDED = 400;

/** Heure d'arrivée estimée, à partir du temps restant. */
const arrivalTime = (remainingS: number) =>
  new Date(Date.now() + remainingS * 1000).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Guidage : carte, bandeau de manœuvre, feuille inférieure avec vitesse, limite et arrivée. */
export default function NavigateScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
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
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <NavigationMap view={view} />

      <View style={[styles.banner, { top: insets.top + spacing.sm }]}>
        <ManeuverCard
          kind={next?.kind ?? "ARRIVE"}
          distance={progress.arrived ? null : progress.distanceToNextM !== null ? formatDistance(progress.distanceToNextM) : null}
          instruction={progress.arrived ? t("navigation.arrived") : next ? describeStep(next, t) : ""}
          arrived={progress.arrived}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("navigation.recenter")}
        onPress={() => setRecenterKey((k) => k + 1)}
        style={[styles.recenter, { top: insets.top + 120 }]}
      >
        <Ionicons name="locate" size={22} color={NAV.action} />
      </Pressable>

      <BottomSheet collapsedHeight={SHEET_COLLAPSED} expandedHeight={SHEET_EXPANDED}>
        {(expanded) => (
          <View style={styles.sheetContent}>
            <View style={styles.speedRow}>
              <View>
                <Text style={[styles.speed, { color: overLimit ? NAV.danger : NAV.text }]}>{Math.round(speedKmh)}</Text>
                <Text style={styles.unit}>km/h</Text>
              </View>
              <View style={styles.limitSign}>
                <Text style={styles.limitText}>{limitKmh !== null ? limitKmh : "–"}</Text>
              </View>
              <View style={styles.etaBox}>
                <Text style={styles.eta}>{progress.arrived ? "" : arrivalTime(progress.remainingS)}</Text>
                <Text style={styles.meta}>
                  {formatDuration(progress.remainingS)} · {formatDistance(progress.remainingM)}
                </Text>
              </View>
            </View>

            <View style={styles.track}>
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>

            {overLimit || offRoute ? (
              <View style={styles.chips}>
                {overLimit ? <Text style={[styles.chip, { backgroundColor: "#FCE8E6", color: NAV.danger }]}>{t("navigation.overLimit")}</Text> : null}
                {offRoute ? <Text style={[styles.chip, { backgroundColor: "#FEF7E0", color: "#B06000" }]}>{t("navigation.offRoute")}</Text> : null}
              </View>
            ) : null}

            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={finish} style={[styles.primary]}>
                <Ionicons name={progress.arrived ? "checkmark" : "stop"} size={18} color="#FFFFFF" />
                <Text style={styles.primaryText}>{progress.arrived ? t("navigation.finish") : t("navigation.stop")}</Text>
              </Pressable>
              {!progress.arrived ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t("navigation.cancelTrip")} onPress={() => setConfirmCancel(true)} style={styles.round}>
                  <Ionicons name="trash-outline" size={20} color={NAV.danger} />
                </Pressable>
              ) : null}
            </View>

            {expanded ? (
              <View style={styles.details}>
                <Text style={styles.detailLine}>{t("navigation.accuracy", { value: fix.accuracyM !== null ? Math.round(fix.accuracyM) : "–" })}</Text>
                <Text style={styles.detailLine}>{t("navigation.points", { count: pointCount })}</Text>
                <Text style={styles.detailLine}>{route.destination.name}</Text>
                {mode === "simulated" ? <Text style={styles.detailLine}>{t("navigation.simulatedBadge")}</Text> : null}
              </View>
            ) : null}
          </View>
        )}
      </BottomSheet>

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
  root: { flex: 1, backgroundColor: "#F1F3F4" },
  banner: { position: "absolute", left: 12, right: 12, zIndex: 3 },
  recenter: {
    position: "absolute",
    right: 12,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: NAV.sheet,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  sheetContent: { flex: 1, gap: 12, paddingTop: 8 },
  speedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  speed: { fontSize: 44, fontWeight: "800", lineHeight: 48 },
  unit: { fontSize: 12, color: NAV.muted, fontWeight: "600" },
  limitSign: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 5,
    borderColor: NAV.limitRing,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  limitText: { fontSize: 20, fontWeight: "800", color: NAV.text },
  etaBox: { alignItems: "flex-end" },
  eta: { fontSize: 22, fontWeight: "800", color: NAV.success },
  meta: { fontSize: 13, color: NAV.muted, fontWeight: "600" },
  track: { height: 5, borderRadius: 3, backgroundColor: NAV.divider, overflow: "hidden" },
  fill: { height: 5, backgroundColor: NAV.route, borderRadius: 3 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { fontSize: 13, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  actions: { flexDirection: "row", alignItems: "center", gap: 10 },
  primary: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: NAV.action,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  round: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FCE8E6",
    alignItems: "center",
    justifyContent: "center",
  },
  details: { gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: NAV.divider },
  detailLine: { fontSize: 14, color: NAV.muted },
});
