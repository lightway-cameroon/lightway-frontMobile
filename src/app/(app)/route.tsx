import { Redirect, Stack, router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { describeStep, formatDistance, formatDuration, NavigationMap, useNavigation, useNavigationModule, viewFromState } from "@/features/navigation";
import { BigButton } from "@/shared/ui/BigButton";
import { Notice } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Aperçu de l'itinéraire : carte, distance, durée, manœuvres, enregistrement de la destination, démarrage. */
export default function RouteScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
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

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: route.destination.name }} />
      <View style={styles.map}>
        <NavigationMap view={view} />
      </View>

      <ScrollView style={[styles.panel, { backgroundColor: theme.surface }]} contentContainerStyle={styles.panelContent}>
        <Text style={[styles.summary, { color: theme.text }]}>
          {formatDistance(route.lengthM)} · {formatDuration(route.durationS)}
        </Text>
        {originIsFallback ? <Notice>{t("navigation.originFallback")}</Notice> : null}
        {route.steps.map((step, index) => (
          <Text key={`${index}-${step.pointIndex}`} style={[styles.step, { color: theme.text }]}>
            {describeStep(step, t)}
          </Text>
        ))}
        {error ? <Notice>{error}</Notice> : null}
        {saved ? <Notice tone="success">{t("destinations.saved")}</Notice> : null}
        <BigButton label={t("navigation.start")} onPress={() => void start("gps")} loading={starting} />
        <BigButton variant="secondary" label={t("navigation.simulate")} onPress={() => void start("simulated")} disabled={starting} />
        <BigButton variant="secondary" label={t("destinations.save")} onPress={() => void saveDestination()} disabled={starting || saved} />
        <BigButton
          variant="secondary"
          label={t("navigation.cancel")}
          onPress={() => {
            actions.cancelPreview();
            router.back();
          }}
          disabled={starting}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  map: { flex: 1 },
  panel: { maxHeight: "50%", borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  panelContent: { padding: spacing.lg, gap: spacing.sm },
  summary: { fontSize: 22, fontWeight: "800" },
  step: { fontSize: 15, lineHeight: 22 },
});
