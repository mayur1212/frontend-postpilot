import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Body, Brand, Button, Icon, Screen, layout } from "@/components/ui";
import { color, radius } from "@/constants/theme";

export default function Welcome() {
  return <Screen centered>
    <Brand />
    <View style={styles.art}>
      <View style={styles.orbitOuter} /><View style={styles.orbitInner} />
      <View style={styles.artRow}>
        <View style={styles.tile}><Icon name="sparkles-outline" tint="#DACEFF" size={32} /></View>
        <Icon name="arrow-forward" tint="#B4A4EF" />
        <View style={styles.activeTile}><Icon name="calendar-outline" tint={color.white} size={40} /></View>
        <Icon name="arrow-forward" tint="#B4A4EF" />
        <View style={styles.tile}><Icon name="paper-plane-outline" tint="#DACEFF" size={31} /></View>
      </View>
    </View>
    <View style={layout.stack}>
      <Text accessibilityRole="header" style={styles.headline}>Create. Schedule.{ "\n" }<Text style={styles.accent}>Publish.</Text></Text>
      <Body subtle>Turn an idea into a post with AI, then schedule it to publish to your business feed.</Body>
    </View>
    <Button label="Get started" icon="arrow-forward" onPress={() => router.push("/register")} />
    <Button label="Sign in" variant="secondary" onPress={() => router.push("/login")} />
  </Screen>;
}
const styles = StyleSheet.create({
  art: { height: 200, borderRadius: radius.large, backgroundColor: color.navy, overflow: "hidden",
    alignItems: "center", justifyContent: "center" },
  orbitOuter: { position: "absolute", width: 282, height: 282, borderWidth: 1, borderColor: "#624B91", borderRadius: 160 },
  orbitInner: { position: "absolute", width: 190, height: 190, borderWidth: 1, borderColor: "#5C4586", borderRadius: 140 },
  artRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  tile: { width: 57, height: 57, borderRadius: 17, backgroundColor: "#49316A", alignItems: "center", justifyContent: "center" },
  activeTile: { width: 76, height: 76, borderRadius: 22, backgroundColor: color.primary, alignItems: "center", justifyContent: "center" },
  headline: { fontSize: 45, lineHeight: 48, fontWeight: "900", letterSpacing: -2.4, color: color.ink },
  accent: { color: color.primary },
});
