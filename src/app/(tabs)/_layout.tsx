import { Tabs } from "expo-router";
import { ColorValue, StyleSheet, View } from "react-native";
import { Icon, IconName } from "@/components/ui";
import { color } from "@/constants/theme";

const tab = (title: string, icon: IconName) => ({
  title, tabBarIcon: ({ color: tint }: { color: ColorValue }) => <Icon name={icon} tint={typeof tint === "string" ? tint : undefined} size={22} />,
});

export const unstable_settings = { anchor: "home" };

export default function TabsLayout() {
  return <Tabs backBehavior="initialRoute" screenOptions={{
    headerShown: false, tabBarActiveTintColor: color.primaryDark, tabBarInactiveTintColor: color.muted,
    tabBarLabelStyle: styles.label, tabBarStyle: styles.bar, tabBarItemStyle: styles.item,
  }}>
    <Tabs.Screen name="home" options={tab("Home", "home-outline")} />
    <Tabs.Screen name="posts" options={tab("Posts", "documents-outline")} />
    <Tabs.Screen name="create" options={{
      title: "Create", tabBarIcon: () => <View style={styles.create}><Icon name="add" tint={color.white} size={23} /></View>,
    }} />
    <Tabs.Screen name="calendar" options={tab("Calendar", "calendar-outline")} />
    <Tabs.Screen name="profile" options={tab("Profile", "person-outline")} />
  </Tabs>;
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.surface, borderTopColor: color.border, minHeight: 62, paddingTop: 2 },
  item: { minHeight: 45 },
  label: { fontSize: 11, fontWeight: "700" },
  create: { height: 32, width: 36, backgroundColor: color.primary, borderRadius: 11, alignItems: "center", justifyContent: "center" },
});
