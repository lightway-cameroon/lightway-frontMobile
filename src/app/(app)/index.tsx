import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NavigationMap, useNavigation, useNavigationModule, viewFromState } from "@/features/navigation";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Accueil : carte plein écran, recherche de destination, accès aux paramètres. Envoie les trajets en attente. */
export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, actions } = useNavigation();
  const { coordinator } = useNavigationModule();
  const view = useMemo(() => viewFromState(state), [state]);

  useEffect(() => {
    void actions.locate();
    void coordinator.syncAll();
  }, [actions, coordinator]);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <NavigationMap view={view} />

      <Pressable
        accessibilityRole="search"
        accessibilityLabel={t("navigation.searchPlaceholder")}
        onPress={() => router.push("/search")}
        style={[styles.search, { top: insets.top + spacing.sm, backgroundColor: theme.surface }]}
      >
        <Ionicons name="search" size={20} color={theme.mutedText} />
        <Text style={[styles.searchText, { color: theme.mutedText }]}>{t("navigation.searchPlaceholder")}</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("home.settings")}
        onPress={() => router.push("/settings")}
        style={[styles.settings, { top: insets.top + spacing.sm, backgroundColor: theme.surface }]}
      >
        <Ionicons name="settings-outline" size={22} color={theme.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  search: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md + 56,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    zIndex: 2,
  },
  searchText: { fontSize: 15, flex: 1 },
  settings: { position: "absolute", right: spacing.md, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", zIndex: 2 },
});
