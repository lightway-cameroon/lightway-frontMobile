import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatDistance, tripStatusLabel, useNavigationModule } from "@/features/navigation";
import type { StoredTrip } from "@/features/navigation";
import { config } from "@/core/config/env";
import { Notice, Screen } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Historique des trajets (backlog H-8) : états, scores, score moyen. Consultable hors ligne. */
export default function TripsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { history, changes } = useNavigationModule();
  const [trips, setTrips] = useState<StoredTrip[]>([]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = () => {
        void history.list().then((result) => {
          if (!active) return;
          if (result.ok) setTrips(result.value);
          else setError(t(`errors.${result.error.code}`));
        });
      };
      load();
      const unsubscribe = changes.subscribe(load);
      return () => {
        active = false;
        unsubscribe();
      };
    }, [history, changes, t]),
  );

  const average = history.averageScore(trips);

  return (
    <Screen>
      <Stack.Screen options={{ title: t("trips.title") }} />
      {config.features.scoring && average !== null ? <Text style={[styles.average, { color: theme.text }]}>{t("trips.average", { score: average })}</Text> : null}
      {error ? <Notice>{error}</Notice> : null}
      {trips.length === 0 ? <Text style={[styles.empty, { color: theme.mutedText }]}>{t("trips.empty")}</Text> : null}
      <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
        {trips.map((trip) => (
          <Pressable key={trip.id} accessibilityRole="button" onPress={() => router.push(`/trip/${trip.id}`)} style={[styles.row, { backgroundColor: theme.surface }]}>
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: theme.text }]}>{trip.destinationName}</Text>
              <Text style={[styles.meta, { color: theme.mutedText }]}>
                {new Date(trip.startedAt).toLocaleString("fr-FR")} · {formatDistance(trip.distanceM)}
              </Text>
              <Text style={[styles.meta, { color: theme.mutedText }]}>{tripStatusLabel(trip.status, trip.evaluation, t)}</Text>
            </View>
            {config.features.scoring && trip.score !== null ? <Text style={[styles.score, { color: theme.primary }]}>{trip.score}</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  average: { fontSize: 18, fontWeight: "800" },
  empty: { fontSize: 15, textAlign: "center", marginTop: spacing.xl },
  row: { borderRadius: 14, padding: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.md },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "700" },
  meta: { fontSize: 13 },
  score: { fontSize: 26, fontWeight: "800" },
});
