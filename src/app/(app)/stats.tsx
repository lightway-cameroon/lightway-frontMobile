import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { formatDistance, useNavigationModule } from "@/features/navigation";
import type { DrivingStatistics } from "@/features/navigation/application/statistics";
import { Notice, Screen } from "@/shared/ui/Screen";
import { config } from "@/core/config/env";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Statistiques de conduite, calculées sur la base locale : disponibles hors connexion. */
export default function StatsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { statistics, changes } = useNavigationModule();
  const [stats, setStats] = useState<DrivingStatistics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = () => {
        void statistics.get().then((result) => {
          if (!active) return;
          if (result.ok) setStats(result.value);
          else setError(t(`errors.${result.error.code}`));
        });
      };
      load();
      const unsubscribe = changes.subscribe(load);
      return () => {
        active = false;
        unsubscribe();
      };
    }, [statistics, changes, t]),
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: t("stats.title") }} />
      {error ? <Notice>{error}</Notice> : null}
      {stats ? (
        <>
          <View style={styles.grid}>
            <Card label={t("stats.trips")} value={String(stats.tripCount)} theme={theme} />
            <Card label={t("stats.distance")} value={formatDistance(stats.totalDistanceM)} theme={theme} />
            {config.features.scoring ? <Card label={t("stats.averageScore")} value={stats.averageScore === null ? "–" : String(stats.averageScore)} theme={theme} /> : null}
            {config.features.scoring ? <Card label={t("stats.excesses")} value={String(stats.totalExcesses)} theme={theme} /> : null}
          </View>
          {config.features.scoring ? (
            <Text style={[styles.note, { color: theme.mutedText }]}>
              {stats.pendingEvaluationCount > 0 ? t("stats.pending", { count: stats.pendingEvaluationCount }) : t("stats.upToDate")}
            </Text>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function Card({ label, value, theme }: { label: string; value: string; theme: ReturnType<typeof useTheme> }) {
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <Text style={[styles.value, { color: theme.primary }]}>{value}</Text>
      <Text style={[styles.label, { color: theme.mutedText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  card: { flexBasis: "48%", flexGrow: 1, borderRadius: 16, padding: spacing.md, gap: spacing.xs },
  value: { fontSize: 26, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "600" },
  note: { fontSize: 13, lineHeight: 18 },
});
