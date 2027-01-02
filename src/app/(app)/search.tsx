import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import type { Place } from "@/features/navigation";
import { useNavigation, useNavigationModule } from "@/features/navigation";
import type { PlaceVisit } from "@/features/navigation/domain/ports/local-cache";
import { Notice, Screen } from "@/shared/ui/Screen";
import { FormField } from "@/shared/ui/FormField";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Recherche d'un lieu : au moins 3 lettres, puis choix d'une destination. */
export default function SearchScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { actions } = useNavigation();
  const { visits } = useNavigationModule();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<PlaceVisit[]>([]);

  useEffect(() => {
    let active = true;
    void visits.recent(8).then((result) => {
      if (active && result.ok) setRecent(result.value);
    });
    return () => {
      active = false;
    };
  }, [visits]);
  const [results, setResults] = useState<Place[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void actions.search(query).then((result) => {
      if (!active) return;
      if (result.ok) {
        setResults(result.value);
        setError(null);
      } else {
        setError(t(`errors.${result.error.code}`));
      }
    });
    return () => {
      active = false;
    };
  }, [actions, query, t]);

  async function choose(place: Place) {
    setChoosing(place.id);
    setError(null);
    const result = await actions.preview(place);
    setChoosing(null);
    if (result.ok) router.push("/route");
    else setError(t(`errors.${result.error.code}`));
  }

  const hint = query.trim().length < 3 ? t("navigation.searchHint") : null;
  const showRecent = query.trim().length < 3 && recent.length > 0;

  return (
    <Screen>
      <Stack.Screen options={{ title: t("navigation.searchTitle") }} />
      <FormField
        icon="search-outline"
        label={t("navigation.searchPlaceholder")}
        value={query}
        onChangeText={setQuery}
        autoFocus
        returnKeyType="search"
      />
      {hint ? <Text style={[styles.hint, { color: theme.mutedText }]}>{hint}</Text> : null}
      {error ? <Notice>{error}</Notice> : null}

      <ScrollView contentContainerStyle={{ gap: spacing.sm }} keyboardShouldPersistTaps="handled">
        {showRecent ? <Text style={[styles.hint, { color: theme.mutedText }]}>{t("search.recent")}</Text> : null}
        {(showRecent ? recent.map((v) => v.place) : results).map((place) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            disabled={choosing !== null}
            onPress={() => void choose(place)}
            style={[styles.row, { backgroundColor: theme.surface }]}
          >
            <Text style={[styles.name, { color: theme.text }]}>{place.name}</Text>
            <Text style={[styles.address, { color: theme.mutedText }]}>{place.address}</Text>
          </Pressable>
        ))}
        {query.trim().length >= 3 && results.length === 0 && !error ? (
          <Text style={[styles.hint, { color: theme.mutedText }]}>{t("navigation.noResult")}</Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 13 },
  row: { borderRadius: 14, padding: spacing.md, gap: spacing.xs },
  name: { fontSize: 16, fontWeight: "700" },
  address: { fontSize: 13 },
});

