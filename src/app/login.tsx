/**
 * Login screen — email + password authentication against the connected school.
 */

import { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useAuthStore } from "@/lib/auth-store";
import { useSchoolStore } from "@/lib/school-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { Button, Card, Title, BodyText, Caption, Muted } from "@/components/ui";
import { ApiClientError } from "@/lib/api";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useAuthStore((s) => s.login);
  const schoolInfo = useSchoolStore((s) => s.schoolInfo);
  const baseUrl = useSchoolStore((s) => s.baseUrl);
  const disconnect = useSchoolStore((s) => s.disconnect);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/tabs");
    } catch (err: any) {
      if (err instanceof ApiClientError && err.status === 404) {
        setError("This school doesn't support mobile login yet. Please contact your school admin.");
      } else if (err instanceof ApiClientError && err.status === 401) {
        setError("Invalid email or password. Please try again.");
      } else {
        setError(err.message || "Login failed. Please check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSwitchSchool() {
    Alert.alert(
      "Switch School?",
      "You will be disconnected from this school and can connect to a different one.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          style: "destructive",
          onPress: async () => {
            await disconnect();
            router.replace("/discover");
          },
        },
      ],
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* School header */}
        <View style={styles.schoolHeader}>
          {schoolInfo?.logoUrl ? (
            // Logo would be loaded via Image — using icon as placeholder
            <View style={styles.logoCircle}>
              <Ionicons name="school" size={40} color={Colors.white} />
            </View>
          ) : (
            <View style={styles.logoCircle}>
              <Ionicons name="school" size={40} color={Colors.white} />
            </View>
          )}
          <Title style={{ color: Colors.white, marginTop: Spacing.md, fontSize: Typography.xl }}>
            {schoolInfo?.schoolName ?? "SckoolSuite"}
          </Title>
          {baseUrl && <Caption style={{ color: Colors.white + "99", marginTop: 2 }}>{baseUrl}</Caption>}
        </View>

        {/* Login form */}
        <Card style={styles.formCard}>
          <BodyText style={{ fontSize: Typography.lg, fontWeight: FontWeight.semibold, marginBottom: Spacing.xs }}>
            Parent Login
          </BodyText>
          <Caption style={{ marginBottom: Spacing.xl }}>
            Sign in with your SckoolSuite parent account
          </Caption>

          {/* Email */}
          <View style={styles.field}>
            <Caption style={{ marginBottom: Spacing.xs }}>Email</Caption>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={Colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.field}>
            <Caption style={{ marginBottom: Spacing.xs }}>Password</Caption>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Your password"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
              />
              <Button
                label=""
                onPress={() => setShowPassword(!showPassword)}
                variant="ghost"
                size="sm"
                style={styles.eyeButton}
              />
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={Colors.textMuted}
                style={styles.eyeIcon}
              />
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
              <Muted style={{ color: Colors.danger, flex: 1 }}>{error}</Muted>
            </View>
          )}

          <Button
            label="Sign In"
            onPress={handleLogin}
            loading={loading}
            fullWidth
            size="lg"
            style={{ marginTop: Spacing.lg }}
          />

          <Button
            label="Connect to a different school"
            variant="ghost"
            onPress={handleSwitchSchool}
            fullWidth
            style={{ marginTop: Spacing.md }}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1 },
  schoolHeader: {
    backgroundColor: Colors.primary,
    paddingTop: 50,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    alignItems: "center",
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.white + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  formCard: {
    margin: Spacing.lg,
    marginTop: -Spacing.xl,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    paddingRight: Spacing.md,
  },
  inputIcon: {
    paddingLeft: Spacing.md,
    paddingRight: Spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: Colors.text,
  },
  eyeButton: {
    position: "absolute",
    right: 0, top: 0, bottom: 0,
    zIndex: 1,
  },
  eyeIcon: {
    position: "absolute",
    right: Spacing.md,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
});
