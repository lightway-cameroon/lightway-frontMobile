import { Modal, StyleSheet, Text, View } from "react-native";
import { BigButton } from "./BigButton";
import { spacing, useTheme } from "./theme";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

/** Fenêtre de confirmation avant une action importante (ex. déconnexion). */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading,
}: ConfirmDialogProps) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.backdrop, { backgroundColor: theme.scrim }]}>
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            {title}
          </Text>
          <Text style={[styles.message, { color: theme.mutedText }]}>{message}</Text>
          <View style={styles.actions}>
            <View style={styles.action}>
              <BigButton variant="secondary" label={cancelLabel} onPress={onCancel} disabled={loading} />
            </View>
            <View style={styles.action}>
              <BigButton label={confirmLabel} onPress={onConfirm} loading={loading} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  card: { width: "100%", maxWidth: 420, borderRadius: 18, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 20, fontWeight: "800", textAlign: "center" },
  message: { fontSize: 15, lineHeight: 22, textAlign: "center" },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  action: { flex: 1 },
});
