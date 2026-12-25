import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Avatar } from "@/components/post";
import { Body, Button, Card, Confirm, Heading, Notice, Screen, SectionTitle, layout } from "@/components/ui";
import { useAction } from "@/hooks/async";
import { logout, useAppSelector } from "@/store";

export default function Profile() {
  const { user, business } = useAppSelector((state) => state.session);
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  if (!user || !business) return null;
  return <Screen>
    <Heading title="Profile" />
    <Card>
      <View style={layout.row}><Avatar name={user.fullName} /><View style={layout.flex}>
        <SectionTitle>{user.fullName}</SectionTitle><Body subtle>{user.email}</Body>
      </View></View>
      <Button label="Edit personal profile" icon="create-outline" variant="secondary" onPress={() => router.push("/account")} />
    </Card>
    <Card>
      <View style={layout.row}><Avatar name={business.businessName} /><View style={layout.flex}>
        <SectionTitle>{business.businessName}</SectionTitle><Body subtle>{business.category} · {business.location}</Body>
      </View></View>
      <Body>{business.description}</Body>
      {!!business.services.length && <Body subtle>Services · {business.services.join(", ")}</Body>}
      {!!business.keywords.length && <Body subtle>Keywords · {business.keywords.join(", ")}</Body>}
      <Button label="Edit business profile" icon="create-outline" variant="secondary" onPress={() => router.push("/business")} />
    </Card>
    <Notice message={action.error} />
    <Button label="Sign out" icon="log-out-outline" variant="danger" onPress={() => setConfirm(true)} disabled={action.busy} />
    <Confirm open={confirm} title="Sign out?" detail="PostPilot will end this session. Queued posts will continue publishing."
      action="Sign out" onCancel={() => setConfirm(false)}
      onConfirm={() => { setConfirm(false); void action.run(logout); }} busy={action.busy} />
  </Screen>;
}
