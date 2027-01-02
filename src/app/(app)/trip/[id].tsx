import { Redirect, Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { formatDistance, NavigationMap, traceView, tripStatusLabel, useNavigationModule } from "@/features/navigation";
import type { StoredTrip, TripPoint } from "@/features/navigation";
import { config } from "@/core/config/env";
import { BigButton } from "@/shared/ui/BigButton";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { LoadingScreen, Notice } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Détail d'un trajet (backlog H-5, H-4, H-8) : trace, marqueurs, score et faits. */
export default function TripDetailScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { history } = useNavigationModule();
  const [trip, setTrip] = useState<StoredTrip | null | undefined>(undefined);
  const [points, setPoints] = useState<TripPoint[]>([]);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Chargement du trajet : résultat appliqué seulement si l'écran est toujours affiché.
  const applyDetail = (detail: Awaited<ReturnType<typeof history.detail>>) => {
    if (!detail.ok) return setMessage({ tone: "error", text: t(`errors.${detail.error.code}`) });
    setTrip(detail.value?.trip ?? null);
    setPoints(detail.value?.points ? [...detail.value.points] : []);
  };

  useEffect(() => {
    let active = true;
    void history.detail(id).then((detail) => {
      if (active) applyDetail(detail);
    });
    return () => {
      active = false;
    };
    // Le chargement ne dépend que de l'identifiant du trajet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function reload() {
    applyDetail(await history.detail(id));
  }

  const view = useMemo(() => traceView(points, trip?.facts ?? []), [points, trip?.facts]);

  if (trip === undefined) return <LoadingScreen />;
  if (trip === null) return <Redirect href="/trips" />;

  async function downloadFacts() {
    const result = await history.refreshEvaluation(id);
    if (result.ok) {
      setMessage({ tone: "success", text: t("trip.factsDownloaded") });
      await reload();
    } else setMessage({ tone: "error", text: t(`errors.${result.error.code}`) });
  }

  async function remove() {
    setConfirmDelete(false);
    const result = await history.remove(id);
    if (result.ok) router.replace("/trips");
    else setMessage({ tone: "error", text: t(`errors.${result.error.code}`) });
  }

  const synced = trip.status === "SYNCHRONISE";
  const excesses = (trip.facts ?? []).filter((f) => f.kind === "EXCESS");

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: trip.destinationName }} />
      <View style={styles.map}>
        <NavigationMap view={view} />
      </View>
      <ScrollView style={[styles.panel, { backgroundColor: theme.surface }]} contentContainerStyle={styles.content}>
        <Text style={[styles.status, { color: theme.text }]}>{tripStatusLabel(trip.status, trip.evaluation, t)}</Text>
        <Text style={[styles.meta, { color: theme.mutedText }]}>
          {new Date(trip.startedAt).toLocaleString("fr-FR")} · {formatDistance(trip.distanceM)} · {t("trip.points", { count: points.length })}
        </Text>
        {config.features.scoring && trip.score !== null ? <Text style={[styles.score, { color: theme.primary }]}>{t("trip.score", { score: trip.score })}</Text> : null}
        {config.features.scoring ? <Text style={[styles.meta, { color: theme.text }]}>{t("trip.excesses", { count: excesses.length })}</Text> : null}
        {config.features.scoring ? (trip.facts ?? []).map((fact, index) => (
          <Text key={index} style={[styles.fact, { color: theme.text }]}>• {fact.label}</Text>
        )) : null}
        {!synced && trip.status !== "ANNULE" ? <Notice>{t("trip.notSynced")}</Notice> : null}
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {config.features.scoring && synced && trip.serverTripId ? (
          <BigButton variant="secondary" label={t("trip.downloadFacts")} onPress={() => void downloadFacts()} />
        ) : null}
        <BigButton variant="secondary" label={t("trip.delete")} onPress={() => setConfirmDelete(true)} />
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title={t("trip.deleteTitle")}
        message={synced ? t("trip.deleteMessage") : t("trip.deleteMessageUnsynced")}
        confirmLabel={t("trip.deleteConfirm")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  map: { flex: 1 },
  panel: { maxHeight: "50%", borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  content: { padding: spacing.lg, gap: spacing.sm },
  status: { fontSize: 20, fontWeight: "800" },
  score: { fontSize: 28, fontWeight: "800" },
  meta: { fontSize: 14 },
  fact: { fontSize: 14, lineHeight: 20 },
});
