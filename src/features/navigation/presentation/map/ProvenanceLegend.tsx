import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import type { Provenance } from "../../domain/entities/map-scene";
import { PROVENANCE_STYLE } from "./provenance-style";
import { spacing, useTheme } from "@/shared/ui/theme";

const ORDER: Provenance[] = ["ADMIN", "OSM", "DEFAULT", "UNKNOWN"];

/** Légende des couleurs de provenance des limites de vitesse. */
export function ProvenanceLegend() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      {ORDER.map((provenance) => (
        <View key={provenance} style={styles.row}>
          <View style={[styles.swatch, { backgroundColor: PROVENANCE_STYLE[provenance].color }]} />
          <Text style={[styles.label, { color: theme.text }]}>{t(`navigation.provenance.${provenance}`)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, padding: spacing.sm, gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  label: { fontSize: 12, fontWeight: "600" },
});
