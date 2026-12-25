import Ionicons from "@expo/vector-icons/Ionicons";
import { ReactNode, useState } from "react";
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, radius } from "@/constants/theme";
import type { PostStatus } from "@/types/api";

export type IconName = keyof typeof Ionicons.glyphMap;
export function Icon({ name, size = 22, tint = color.primary }: { name: IconName; size?: number; tint?: string }) {
  return <Ionicons name={name} size={size} color={tint} accessible={false} aria-hidden />;
}

export function Screen({ children, wide, centered, refreshing, onRefresh }: {
  children: ReactNode; wide?: boolean; centered?: boolean; refreshing?: boolean; onRefresh?: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, centered && styles.centered]}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.primary} /> : undefined}>
          <View style={[styles.content, wide && styles.wide]}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Brand() {
  return <View style={styles.row}><View style={styles.brandMark}><Icon name="paper-plane" size={20} tint={color.white} /></View>
    <Text style={styles.brandName}>PostPilot <Text style={styles.brandAccent}>AI</Text></Text></View>;
}

export function Heading({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: () => void; action?: ReactNode }) {
  return <View style={styles.heading}>
    {back && <IconButton icon="arrow-back" label="Go back" onPress={back} />}
    <View style={styles.flex}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {action}
  </View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.section}>{children}</Text>;
}

export function Body({ children, subtle }: { children: ReactNode; subtle?: boolean }) {
  return <Text style={subtle ? styles.subtitle : styles.body}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ label, onPress, icon, variant = "primary", busy, disabled }: {
  label: string; onPress: () => void; icon?: IconName;
  variant?: "primary" | "secondary" | "quiet" | "danger"; busy?: boolean; disabled?: boolean;
}) {
  const tint = variant === "primary" ? color.white : variant === "danger" ? color.red : color.primaryDark;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!(busy || disabled), busy: !!busy }}
    disabled={busy || disabled}
    onPress={onPress} style={({ pressed }) => [styles.button, styles[variant], (pressed || disabled) && styles.faded]}>
    {busy ? <ActivityIndicator color={tint} /> : icon && <Icon name={icon} size={18} tint={tint} />}
    <Text style={[styles.buttonText, { color: tint }]}>{label}</Text>
  </Pressable>;
}

export function IconButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.iconButton, (pressed || disabled) && styles.faded]}>
    <Icon name={icon} size={21} tint={color.ink} />
  </Pressable>;
}

export function Field({ label, trailing, multiline, style, ...props }: TextInputProps & {
  label: string; trailing?: ReactNode;
}) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.inputContainer, multiline && styles.multiContainer]}>
      <TextInput {...props} accessibilityLabel={label} style={[styles.input, multiline && styles.multiline, style]}
        multiline={multiline} placeholderTextColor={color.muted} />
      {trailing}
    </View>
  </View>;
}

export function Dropdown({ label, value, values, onChange, search }: {
  label: string; value: string; values: readonly string[]; onChange: (value: string) => void; search?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  function close() { setOpen(false); setFilter(""); }
  const options = values.filter((option) => option.toLowerCase().includes(filter.trim().toLowerCase()));
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value || "choose an option"}`}
      accessibilityState={{ expanded: open }} onPress={() => setOpen(true)} style={styles.select}>
      <Text style={styles.body} numberOfLines={1}>{value || "Choose an option"}</Text><Icon name="chevron-down" size={18} />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}>
        <View accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.space}><SectionTitle>{label}</SectionTitle><IconButton icon="close" label="Close options" onPress={close} /></View>
          {search && <Field label={`Search ${label.toLowerCase()}`} value={filter} onChangeText={setFilter} autoCapitalize="none" />}
          <FlatList keyboardShouldPersistTaps="handled" data={options} keyExtractor={(item) => item}
            ListEmptyComponent={<Body subtle>No matching options.</Body>}
            renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={item} accessibilityState={{ selected: value === item }}
              style={[styles.option, value === item && styles.optionSelected]} onPress={() => { onChange(item); close(); }}>
              <Text style={styles.body}>{item}</Text>{value === item && <Icon name="checkmark" size={18} />}
            </Pressable>} />
        </View>
      </View>
    </Modal>
  </View>;
}

export function Notice({ message, kind = "error" }: { message?: string | null; kind?: "error" | "success" }) {
  if (!message) return null;
  const tint = kind === "error" ? color.red : color.green;
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite"
    style={[styles.notice, { backgroundColor: kind === "error" ? color.rose : color.mint }]}>
    <Icon name={kind === "error" ? "alert-circle-outline" : "checkmark-circle-outline"} size={20} tint={tint} />
    <Text style={[styles.noticeText, { color: tint }]}>{message}</Text>
  </View>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={label} style={styles.loading}>
    <ActivityIndicator size="large" color={color.primary} /><Body subtle>{label}</Body>
  </View>;
}

export function Empty({ title, detail, icon = "file-tray-outline", action }: {
  title: string; detail?: string; icon?: IconName; action?: ReactNode;
}) {
  return <Card style={styles.empty}><View style={styles.emptyIcon}><Icon name={icon} size={27} /></View>
    <SectionTitle>{title}</SectionTitle>{detail ? <Body subtle>{detail}</Body> : null}{action}</Card>;
}

export function Failure({ message, retry }: { message: string; retry: () => void }) {
  return <View style={styles.field}><Notice message={message} /><Button variant="secondary" label="Try again" onPress={retry} /></View>;
}

const statusTone = {
  draft: { background: color.lavender, text: color.primaryDark },
  scheduled: { background: color.cream, text: color.amber },
  published: { background: color.mint, text: color.green },
  failed: { background: color.rose, text: color.red },
};
export function StatusBadge({ status }: { status: PostStatus }) {
  const tone = statusTone[status];
  return <View style={[styles.badge, { backgroundColor: tone.background }]}><Text style={[styles.badgeText, { color: tone.text }]}>
    {status.charAt(0).toUpperCase() + status.slice(1)}</Text></View>;
}

export function Confirm({ open, title, detail, action, busy, onCancel, onConfirm }: {
  open: boolean; title: string; detail: string; action: string; busy?: boolean;
  onCancel: () => void; onConfirm: () => void;
}) {
  return <Modal transparent visible={open} animationType="fade" onRequestClose={onCancel}>
    <View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}>
      <SectionTitle>{title}</SectionTitle><Body subtle>{detail}</Body>
      <Button label={action} variant="danger" onPress={onConfirm} busy={busy} />
      <Button label="Cancel" variant="quiet" onPress={onCancel} disabled={busy} />
    </View></View>
  </Modal>;
}

export const layout = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  flex: { flex: 1, minWidth: 0 },
  stack: { gap: 10 },
});
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  flex: { flex: 1, minWidth: 0 },
  scroll: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 32 },
  centered: { justifyContent: "center" },
  content: { width: "100%", maxWidth: 690, alignSelf: "center", gap: 18 },
  wide: { maxWidth: 1080 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  space: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  brandMark: { width: 37, height: 37, borderRadius: 12, backgroundColor: color.primary, alignItems: "center", justifyContent: "center" },
  brandName: { color: color.ink, fontWeight: "800", fontSize: 21, letterSpacing: -0.8 },
  brandAccent: { color: color.primary },
  heading: { flexDirection: "row", gap: 12, alignItems: "center", marginBottom: 2 },
  title: { color: color.ink, fontSize: 29, fontWeight: "800", letterSpacing: -1.15 },
  subtitle: { color: color.muted, fontSize: 14, lineHeight: 21 },
  section: { color: color.ink, fontSize: 18, fontWeight: "700", letterSpacing: -0.35 },
  body: { color: color.ink, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: color.surface, borderRadius: radius.medium, borderWidth: 1, borderColor: color.border, padding: 16, gap: 14 },
  button: { minHeight: 46, borderRadius: radius.small, paddingHorizontal: 15, paddingVertical: 10,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primary: { backgroundColor: color.primary },
  secondary: { backgroundColor: color.lavender },
  quiet: { backgroundColor: "transparent" },
  danger: { backgroundColor: color.rose },
  buttonText: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  faded: { opacity: 0.65 },
  iconButton: { width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center",
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  field: { gap: 6 },
  label: { fontSize: 13, color: color.ink, fontWeight: "700" },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: color.surface,
    borderColor: color.border, borderWidth: 1, borderRadius: radius.small, minHeight: 48 },
  multiContainer: { alignItems: "flex-start" },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: color.ink },
  multiline: { minHeight: 94, textAlignVertical: "top" },
  select: { paddingLeft: 12, paddingRight: 10, minHeight: 48, backgroundColor: color.surface, borderWidth: 1,
    borderColor: color.border, borderRadius: radius.small, flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", gap: 6 },
  scrim: { flex: 1, backgroundColor: "#160C33AA", alignItems: "center", justifyContent: "center", padding: 20 },
  dialog: { width: "100%", maxWidth: 490, maxHeight: "82%", borderRadius: radius.large, padding: 20, backgroundColor: color.surface, gap: 12 },
  option: { paddingHorizontal: 10, paddingVertical: 12, minHeight: 44, borderRadius: 8,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  optionSelected: { backgroundColor: color.lavender },
  notice: { padding: 12, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20 },
  loading: { alignItems: "center", justifyContent: "center", gap: 12, padding: 45 },
  empty: { alignItems: "center", paddingVertical: 28 },
  emptyIcon: { width: 54, height: 54, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: color.lavender },
  badge: { borderRadius: 100, alignSelf: "flex-start", paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 11, fontWeight: "800" },
});
