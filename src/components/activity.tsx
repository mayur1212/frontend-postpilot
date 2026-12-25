import { StyleSheet, View } from "react-native";
import { color } from "@/constants/theme";
import type { Activity } from "@/types/api";
import { formatDate } from "@/utils/date";
import { Body, Icon, layout } from "./ui";

export function ActivityRows({ items }: { items: Activity[] }) {
  return <>{items.map((item) => <View key={item.id} style={styles.row}>
    <View style={styles.icon}><Icon name={item.action === "published" ? "paper-plane-outline" : "time-outline"} size={17}
      tint={item.status === "failed" ? color.red : color.primary} /></View>
    <View style={layout.flex}><Body>{item.message}</Body><Body subtle>{formatDate(item.createdAt)}</Body></View>
  </View>)}</>;
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 9,
    borderBottomColor: color.border, borderBottomWidth: StyleSheet.hairlineWidth },
  icon: { padding: 8, backgroundColor: color.lavender, borderRadius: 10 },
});
