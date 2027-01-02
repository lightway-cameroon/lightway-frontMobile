import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ManeuverKind } from "../../domain/entities/route";
import { NAV } from "./navigation-style";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** Pictogramme de la manœuvre, façon bandeau de navigation. */
export const maneuverIcon = (kind: ManeuverKind): IconName => {
  switch (kind) {
    case "LEFT":
      return "arrow-undo";
    case "RIGHT":
      return "arrow-redo";
    case "ARRIVE":
      return "flag";
    default:
      return "navigate";
  }
};

interface ManeuverCardProps {
  readonly kind: ManeuverKind;
  readonly distance: string | null;
  readonly instruction: string;
  readonly arrived: boolean;
}

/** Bandeau de la prochaine manœuvre : pictogramme, distance et instruction, sur fond sombre. */
export function ManeuverCard({ kind, distance, instruction, arrived }: ManeuverCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <Ionicons name={arrived ? "flag" : maneuverIcon(kind)} size={34} color={NAV.bannerText} />
      </View>
      <View style={styles.text}>
        {distance ? <Text style={styles.distance}>{distance}</Text> : null}
        <Text style={styles.instruction} numberOfLines={2}>
          {instruction}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: NAV.banner,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: NAV.success,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1, gap: 2 },
  distance: { color: NAV.bannerText, fontSize: 24, fontWeight: "800" },
  instruction: { color: NAV.bannerText, fontSize: 15, fontWeight: "600", lineHeight: 20 },
});
