import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { businessCategories, color } from "@/constants/theme";
import { useAction } from "@/hooks/async";
import { businessApi } from "@/services/postpilot";
import { logout, sessionActions, useAppDispatch, useAppSelector } from "@/store";
import { splitTags } from "@/utils/forms";
import { Brand, Button, Card, Confirm, Dropdown, Field, Heading, Icon, Notice, Screen, layout } from "./ui";

export function BusinessForm({ onboarding }: { onboarding?: boolean }) {
  const business = useAppSelector((state) => state.session.business);
  const dispatch = useAppDispatch();
  const [name, setName] = useState(business?.businessName || "");
  const [category, setCategory] = useState(business?.category || "");
  const [description, setDescription] = useState(business?.description || "");
  const [services, setServices] = useState(business?.services.join(", ") || "");
  const [location, setLocation] = useState(business?.location || "");
  const [keywords, setKeywords] = useState(business?.keywords || []);
  const [keyword, setKeyword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  function addKeyword() {
    const added = keyword.trim();
    if (!added) return;
    if (!keywords.includes(added) && keywords.length >= 16) {
      action.setError("You can add up to 16 keywords.");
      return;
    }
    setKeywords([...new Set([...keywords, added])]);
    setKeyword("");
    action.setError(null);
  }
  function back() {
    if (router.canGoBack()) router.back(); else router.replace("/profile");
  }
  function save() {
    void action.run(async () => {
      if (!name.trim() || !category || !description.trim() || !location.trim()) {
        throw new Error("Enter your business name, category, description, and location.");
      }
      const saved = await businessApi.save({
        businessName: name.trim(), category, description: description.trim(), services: splitTags(services),
        location: location.trim(), keywords: [...new Set([...keywords, keyword.trim()].filter(Boolean))],
      }, !!business);
      dispatch(sessionActions.setBusiness(saved));
      if (!onboarding) back();
    });
  }
  return <Screen>
    {onboarding && <Brand />}
    <Heading title={onboarding ? "Set up your business" : "Edit business profile"}
      subtitle="PostPilot uses these details to tailor your content."
      back={onboarding ? undefined : back} />
    <Card>
      <Field label="Business name" value={name} onChangeText={setName} maxLength={120} />
      <Dropdown label="Business category" value={category} values={businessCategories} onChange={setCategory} />
      <Field label="Business description" multiline value={description} onChangeText={setDescription} maxLength={1800} />
      <Field label="Services" value={services} onChangeText={setServices} placeholder="Separate services with commas" />
      <Field label="Location" value={location} onChangeText={setLocation} maxLength={140} />
      <Field label="Keyword" value={keyword} onChangeText={setKeyword} maxLength={80} onSubmitEditing={addKeyword}
        trailing={<Button label="Add" variant="quiet" onPress={addKeyword} />} />
      <View style={layout.wrap}>{keywords.map((word) => <Pressable key={word} accessibilityRole="button"
        accessibilityLabel={`Remove keyword ${word}`} onPress={() => setKeywords(keywords.filter((item) => item !== word))}
        style={styles.keyword}><Text style={styles.tagText}>{word}</Text><Icon name="close" size={15} /></Pressable>)}</View>
      <Notice message={action.error} />
      <Button label="Save business profile" icon="checkmark" busy={action.busy} onPress={save} />
    </Card>
    {onboarding && <Button label="Sign out" variant="quiet" onPress={() => setConfirm(true)} disabled={action.busy} />}
    <Confirm open={confirm} title="Sign out?" detail="You can sign in again to finish your business profile."
      action="Sign out" busy={action.busy} onCancel={() => setConfirm(false)}
      onConfirm={() => { setConfirm(false); void action.run(logout); }} />
  </Screen>;
}
const styles = StyleSheet.create({
  keyword: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, minHeight: 44,
    backgroundColor: color.lavender, borderRadius: 20, gap: 5 },
  tagText: { fontSize: 13, color: color.primaryDark, fontWeight: "700" },
});
