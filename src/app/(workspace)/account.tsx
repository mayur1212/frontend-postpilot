import { router } from "expo-router";
import { useState } from "react";
import { Button, Card, Field, Heading, Notice, Screen } from "@/components/ui";
import { useAction } from "@/hooks/async";
import { authApi } from "@/services/postpilot";
import { sessionActions, useAppDispatch, useAppSelector } from "@/store";
import { emailValid } from "@/utils/forms";

export default function Account() {
  const user = useAppSelector((state) => state.session.user);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const dispatch = useAppDispatch();
  const action = useAction();
  const changedEmail = email.trim().toLowerCase() !== user?.email;
  function back() {
    if (router.canGoBack()) router.back(); else router.replace("/profile");
  }
  return <Screen>
    <Heading title="Edit personal profile" back={back} />
    <Card>
      <Field label="Full name" autoComplete="name" value={fullName} onChangeText={setFullName} maxLength={100} />
      <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
        autoComplete="email" maxLength={254} />
      {changedEmail && <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword}
        autoComplete="current-password" secureTextEntry autoCapitalize="none" />}
      <Notice message={action.error} />
      <Button label="Save changes" busy={action.busy} onPress={() => void action.run(async () => {
        if (!fullName.trim() || !emailValid(email)) throw new Error("Enter your full name and a valid email address.");
        if (changedEmail && !currentPassword) throw new Error("Enter your current password to change your email.");
        dispatch(sessionActions.setUser(await authApi.update({
          fullName: fullName.trim(), email: email.trim(), ...(changedEmail ? { currentPassword } : {}),
        })));
        back();
      })} />
    </Card>
  </Screen>;
}
