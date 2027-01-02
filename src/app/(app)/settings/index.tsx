import { router, Stack } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useIdentityUseCases } from "@/features/identity";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { MenuRow } from "@/shared/ui/MenuRow";
import { Screen } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

export default function SettingsScreen() {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    // Le garde de (app)/_layout ramène à la connexion dès que la session est fermée.
    await useCases.signOut();
    setLoggingOut(false);
    setConfirmOpen(false);
  }

  return (
    <>
      <Screen>
        <Stack.Screen options={{ title: t("settings.title") }} />
        <View style={{ gap: spacing.sm }}>
          <MenuRow icon="person-outline" label={t("settings.profile")} onPress={() => router.push("/settings/profile")} />
          <MenuRow icon="shield-checkmark-outline" label={t("settings.consents")} onPress={() => router.push("/settings/consents")} />
        <MenuRow icon="stats-chart-outline" label={t("settings.stats")} onPress={() => router.push("/stats")} />
        <MenuRow icon="bicycle-outline" label={t("settings.trips")} onPress={() => router.push("/trips")} />
        <MenuRow icon="bookmark-outline" label={t("settings.destinations")} onPress={() => router.push("/destinations")} />
        </View>
        <MenuRow icon="log-out-outline" label={t("common.logout")} tone="danger" onPress={() => setConfirmOpen(true)} />
      </Screen>

      <ConfirmDialog
        visible={confirmOpen}
        title={t("settings.logoutTitle")}
        message={t("settings.logoutMessage")}
        confirmLabel={t("settings.logoutConfirm")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => void logout()}
        onCancel={() => setConfirmOpen(false)}
        loading={loggingOut}
      />
    </>
  );
}
