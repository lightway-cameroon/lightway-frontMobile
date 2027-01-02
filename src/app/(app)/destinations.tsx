import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation, useNavigationModule } from "@/features/navigation";
import type { SavedDestination } from "@/features/navigation";
import { Notice, Screen } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Destinations enregistrées (backlog H-9) : lister, lancer un itinéraire, supprimer. */
export default function DestinationsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { destinations, changes } = useNavigationModule();
  const { actions } = useNavigation();
  const [items, setItems] = useState<SavedDestination[]>([]);
  const [error, setError] = useState<string | null>(null);

  const applyList = (result: Awaited<ReturnType<typeof destinations.list>>) => {
    if (result.ok) setItems(result.value);
    else setError(t(`errors.${result.error.code}`));
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      void destinations.list().then((result) => {
        if (active) applyList(result);
      });
    };
    load();
    const unsubscribe = changes.subscribe(load);
    return () => {
      active = false;
      unsubscribe();
    };
    // Chargement initial et à chaque synchronisation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinations, changes]);

  async function go(item: SavedDestination) {
    const result = await actions.preview({ id: item.id, name: item.name, address: item.address, position: item.position });
    if (result.ok) router.push("/route");
    else setError(t(`errors.${result.error.code}`));
  }

  async function remove(item: SavedDestination) {
    await destinations.remove(item.id);
    applyList(await destinations.list());
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t("destinations.title") }} />
      {error ? <Notice>{error}</Notice> : null}
      {items.length === 0 ? <Text style={[styles.empty, { color: theme.mutedText }]}>{t("destinations.empty")}</Text> : null}
      <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
        {items.map((item) => (
          <View key={item.id} style={[styles.row, { backgroundColor: theme.surface }]}>
            <Pressable accessibilityRole="button" style={styles.text} onPress={() => void go(item)}>
              <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
              <Text style={[styles.address, { color: theme.mutedText }]}>{item.address}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t("destinations.delete")} onPress={() => void remove(item)}>
              <Text style={[styles.delete, { color: theme.danger }]}>{t("destinations.delete")}</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 15, textAlign: "center", marginTop: spacing.xl },
  row: { borderRadius: 14, padding: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.md },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "700" },
  address: { fontSize: 13 },
  delete: { fontSize: 14, fontWeight: "700" },
});
