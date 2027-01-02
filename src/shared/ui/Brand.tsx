import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { useTheme } from "./theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** Nom affiché dans l'application. */
export const APP_NAME = "LightWay Cameroon";

/** Logo officiel LightWay Cameroon (image transparente), proportions conservées. */
const LOGO_RATIO = 342 / 385;
export function AppLogo({ size = 120 }: { size?: number }) {
  return (
    <View style={styles.logo}>
      <Image
        source={require("../../../assets/images/logo.png")}
        accessibilityLabel={APP_NAME}
        resizeMode="contain"
        style={{ width: size, height: size * LOGO_RATIO }}
      />
    </View>
  );
}

/** Icône de titre d'un écran (enveloppe, cadenas, personne…). */
export function HeroIcon({ name }: { name: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.hero, { backgroundColor: theme.surface }]}>
      <Ionicons name={name} size={44} color={theme.primary} />
    </View>
  );
}

/** Vagues décoratives en bas de l'écran. */
export function WaveBottom() {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={styles.bottom}>
      <Svg width="100%" height={220} viewBox="0 0 400 220" preserveAspectRatio="none">
        <Path d="M0 90 C100 40 220 130 400 70 L400 220 L0 220 Z" fill={theme.waveA} />
        <Path d="M0 140 C120 100 260 170 400 120 L400 220 L0 220 Z" fill={theme.waveB} />
      </Svg>
    </View>
  );
}

/** Skyline et route en perspective, en bas de l'accueil. */
export function CityRoad() {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={styles.bottom}>
      <Svg width="100%" height={260} viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice">
        <Rect x="20" y="150" width="40" height="80" fill={theme.waveA} />
        <Rect x="70" y="118" width="30" height="112" fill={theme.waveB} />
        <Rect x="110" y="165" width="50" height="65" fill={theme.waveA} />
        <Rect x="170" y="108" width="36" height="122" fill={theme.waveB} />
        <Rect x="216" y="145" width="44" height="85" fill={theme.waveA} />
        <Rect x="270" y="125" width="34" height="105" fill={theme.waveB} />
        <Rect x="314" y="160" width="60" height="70" fill={theme.waveA} />
        <Path d="M160 200 L240 200 L360 260 L40 260 Z" fill={theme.primary} />
        <Path d="M200 210 L200 250" stroke={theme.onPrimary} strokeWidth={4} strokeDasharray="10 8" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: "center" },
  hero: {
    alignSelf: "center",
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
