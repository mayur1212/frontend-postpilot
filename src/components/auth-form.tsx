import { router } from "expo-router";
import { useState } from "react";
import { authenticate, useAppSelector } from "@/store";
import { useAction } from "@/hooks/async";
import { emailValid } from "@/utils/forms";
import { Brand, Button, Card, Field, Heading, IconButton, Notice, Screen } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const register = mode === "register";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const banner = useAppSelector((state) => state.session.message);
  const action = useAction();
  function submit() {
    void action.run(async () => {
      if (register && !fullName.trim()) throw new Error("Enter your full name.");
      if (!emailValid(email)) throw new Error("Enter a valid email address.");
      if (!password || (register && password.length < 8)) throw new Error(register ? "Use at least 8 characters for your password." : "Enter your password.");
      if (register && password !== confirm) throw new Error("The passwords do not match.");
      await authenticate(mode, { email: email.trim(), password, ...(register ? { fullName: fullName.trim() } : {}) });
    });
  }
  return <Screen centered>
    <Brand />
    <Heading title={register ? "Create your account" : "Welcome back"} back={() => router.replace("/")} />
    <Card>
      <Notice message={action.error || banner} />
      {register && <Field label="Full name" value={fullName} onChangeText={setFullName} maxLength={100} autoComplete="name" />}
      <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
        autoComplete="email" maxLength={254} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry={!visible}
        autoCapitalize="none" autoComplete={register ? "new-password" : "current-password"}
        trailing={<IconButton label={visible ? "Hide password" : "Show password"} icon={visible ? "eye-off-outline" : "eye-outline"}
          onPress={() => setVisible(!visible)} />} />
      {register && <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry={!visible}
        autoCapitalize="none" autoComplete="new-password" />}
      <Button label={register ? "Create account" : "Sign in"} onPress={submit} busy={action.busy} />
    </Card>
    <Button label={register ? "Already have an account? Sign in" : "New to PostPilot? Create an account"} variant="quiet"
      onPress={() => router.replace(register ? "/login" : "/register")} disabled={action.busy} />
  </Screen>;
}
