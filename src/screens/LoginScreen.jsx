import { useRef, useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import AppButton from "../components/AppButton";
import { Field, PageHeader, Screen, styles } from "../components/ui";
import { useApp } from "../context/AppProvider";
import { fieldErrors, loginSchema, registrationSchema } from "../lib/validation";

export default function LoginScreen({ registering = false }) {
  const { login, register } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  async function submit() {
    if (submitting.current) return;
    const schema = registering ? registrationSchema : loginSchema;
    const result = schema.safeParse({ email, password });
    setAuthError("");
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      return;
    }
    setErrors({});
    submitting.current = true;
    setPending(true);
    try {
      if (registering) {
        await register(result.data);
        router.replace("/login");
      } else {
        await login(result.data);
      }
    } catch (error) {
      setErrors(error.fields ?? {});
      setAuthError(error.message);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <Screen>
      <AppButton
        text={registering ? "Back to login" : "Back to welcome"}
        variant="secondary"
        disabled={pending}
        onPress={() => router.replace(registering ? "/login" : "/")}
      />
      <PageHeader
        title={registering ? "Create your account." : "Welcome back."}
        subtitle={registering ? "Start a private lift log." : "Log in to your lift log."}
      />
      <View style={{ gap: 20 }}>
        <Field label="Email" value={email} onChangeText={setEmail} error={errors.email}
          placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none"
          autoCorrect={false} autoComplete="email" editable={!pending} />
        <Field label="Password" value={password} onChangeText={setPassword} error={errors.password}
          helper={registering ? "Use at least 8 characters." : undefined}
          placeholder="Enter your password" secureTextEntry={!visible} autoCapitalize="none"
          autoCorrect={false} autoComplete={registering ? "new-password" : "current-password"}
          onSubmitEditing={submit} returnKeyType="go" editable={!pending} />
        <AppButton text={visible ? "Hide password" : "Show password"} variant="secondary"
          disabled={pending} onPress={() => setVisible(!visible)} />
        {!!authError && <Text accessibilityLiveRegion="polite" style={styles.error}>{authError}</Text>}
        <AppButton text={registering ? "Create account" : "Log in"} busy={pending} onPress={submit} />
        {!registering && <AppButton text="Create an account" variant="secondary"
          disabled={pending} onPress={() => router.push("/register")} />}
      </View>
    </Screen>
  );
}
