import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useIdentityUseCases } from "@/features/identity";
import { AuthScreen } from "@/shared/ui/AuthScreen";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { Notice } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

export default function RegisterScreen() {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const result = await useCases.register({ name, email, password });
    // En cas de succès, la session est ouverte : le garde de (auth)/_layout
    // redirige directement vers l'accueil, sans passer par la connexion.
    if (!result.ok) {
      setError(t(`errors.${result.error.code}`));
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen
      showBack
      icon="person-add-outline"
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
    >
      <View style={{ gap: spacing.sm }}>
        <FormField icon="person-outline" label={t("auth.register.name")} value={name} onChangeText={setName} autoComplete="name" />
        <FormField
          icon="mail-outline"
          label={t("fields.email")}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <FormField
          icon="lock-closed-outline"
          label={t("fields.password")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="newPassword"
        />
      </View>

      {error ? <Notice>{error}</Notice> : null}
      <BigButton
        label={t("auth.register.submit")}
        onPress={submit}
        loading={submitting}
        disabled={!name || !email || !password}
      />
    </AuthScreen>
  );
}
