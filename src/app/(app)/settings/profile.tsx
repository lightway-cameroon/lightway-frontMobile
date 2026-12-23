import { Stack } from "expo-router";
import { View } from "react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type Profile, useIdentityUseCases, useSession } from "@/features/identity";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { LoadingScreen, Notice, Screen } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

export default function ProfileScreen() {
  const session = useSession();
  if (session.status !== "signedIn") return <LoadingScreen />;
  return <ProfileForm key={session.profile.name} initial={session.profile} />;
}

function ProfileForm({ initial }: { initial: Profile }) {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save() {
    setSubmitting(true);
    setMessage(null);
    const result = await useCases.updateProfile({ name: name.trim(), phone: phone.trim() || null });
    setSubmitting(false);
    setMessage(
      result.ok
        ? { tone: "success", text: t("profile.saved") }
        : { tone: "error", text: t(`errors.${result.error.code}`) },
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t("profile.title") }} />
      <View style={{ gap: spacing.sm }}>
        <FormField label={t("profile.name")} value={name} onChangeText={setName} autoComplete="name" />
        <FormField
          label={t("profile.phone")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
      </View>
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      <BigButton label={t("common.save")} onPress={save} loading={submitting} disabled={name.trim().length === 0} />
    </Screen>
  );
}
