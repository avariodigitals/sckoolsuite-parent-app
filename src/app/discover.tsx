/**
 * Discover screen — the school connection flow.
 * Supports 4 methods: deep link (handled in _layout), QR scan, school code, manual URL.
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
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";

import { useSchoolStore } from "@/lib/school-store";
import { resolveSchoolCode } from "@/lib/api";
import { Colors, Spacing, Radius, Typography, FontWeight, Shadows } from "@/constants/theme";
import { Button, Card, Title, BodyText, Caption, Muted } from "@/components/ui";
import { normaliseUrl, isValidUrl } from "@/lib/utils";

type Method = "menu" | "qr" | "code" | "manual";

export default function DiscoverScreen() {
  const [method, setMethod] = useState<Method>("menu");
  const [schoolCode, setSchoolCode] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = useSchoolStore((s) => s.connect);
  const isConnecting = useSchoolStore((s) => s.isConnecting);

  async function handleConnect(url: string) {
    setError(null);
    setLoading(true);
    try {
      await connect(url);
      router.replace("/login");
    } catch (err: any) {
      setError(err.message || "Could not connect to this school. Please check the URL and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSchoolCode() {
    if (!schoolCode.trim()) {
      setError("Please enter a school code.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await resolveSchoolCode(schoolCode.trim());
      await connect(result.apiBaseUrl);
      router.replace("/login");
    } catch (err: any) {
      setError(err.message || "School code not found. Please check and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleManualUrl() {
    const url = normaliseUrl(manualUrl);
    if (!isValidUrl(url)) {
      setError("Please enter a valid URL (e.g. https://your-school.vercel.app).");
      return;
    }
    await handleConnect(url);
  }

  if (method === "qr") {
    return <QrScanner onScanned={handleConnect} onBack={() => setMethod("menu")} error={error} />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <Ionicons name="school" size={48} color={Colors.white} />
          </View>
          <Title style={{ color: Colors.white, marginTop: Spacing.lg }}>SckoolSuite</Title>
          <BodyText style={{ color: Colors.white + "CC", marginTop: Spacing.xs, textAlign: "center" }}>
            Connect to your child's school to get started
          </BodyText>
        </View>

        {/* Method cards */}
        <View style={styles.methods}>
          {method === "menu" && (
            <>
              <MethodCard
                icon="qr-code-outline"
                title="Scan QR Code"
                description="Scan the QR code shown on your school's parent portal"
                onPress={() => setMethod("qr")}
              />
              <MethodCard
                icon="key-outline"
                title="Enter School Code"
                description="Have a short school code? Type it here"
                onPress={() => setMethod("code")}
              />
              <MethodCard
                icon="globe-outline"
                title="Enter School URL"
                description="Know your school's web address? Enter it manually"
                onPress={() => setMethod("manual")}
              />
            </>
          )}

          {method === "code" && (
            <Card>
              <BodyText style={{ marginBottom: Spacing.md, fontWeight: FontWeight.semibold }}>
                Enter School Code
              </BodyText>
              <Caption style={{ marginBottom: Spacing.lg }}>
                Your school's admin can provide this code (e.g. ACME-NG).
              </Caption>
              <TextInput
                style={styles.input}
                placeholder="e.g. ACME-NG"
                placeholderTextColor={Colors.textMuted}
                value={schoolCode}
                onChangeText={setSchoolCode}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              {error && <Muted style={{ color: Colors.danger, marginTop: Spacing.sm }}>{error}</Muted>}
              <View style={styles.buttonRow}>
                <Button label="Back" variant="ghost" onPress={() => { setMethod("menu"); setError(null); }} />
                <Button
                  label="Connect"
                  loading={loading}
                  onPress={handleSchoolCode}
                  style={{ flex: 1, marginLeft: Spacing.sm }}
                />
              </View>
            </Card>
          )}

          {method === "manual" && (
            <Card>
              <BodyText style={{ marginBottom: Spacing.md, fontWeight: FontWeight.semibold }}>
                Enter School URL
              </BodyText>
              <Caption style={{ marginBottom: Spacing.lg }}>
                The full web address of your school's SckoolSuite portal.
              </Caption>
              <TextInput
                style={styles.input}
                placeholder="https://your-school.vercel.app"
                placeholderTextColor={Colors.textMuted}
                value={manualUrl}
                onChangeText={setManualUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              {error && <Muted style={{ color: Colors.danger, marginTop: Spacing.sm }}>{error}</Muted>}
              <View style={styles.buttonRow}>
                <Button label="Back" variant="ghost" onPress={() => { setMethod("menu"); setError(null); }} />
                <Button
                  label="Connect"
                  loading={loading}
                  onPress={handleManualUrl}
                  style={{ flex: 1, marginLeft: Spacing.sm }}
                />
              </View>
            </Card>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── QR Scanner sub-component ───────────────────────────────────────────────

function QrScanner({
  onScanned,
  onBack,
  error,
}: {
  onScanned: (url: string) => void;
  onBack: () => void;
  error: string | null;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return <View style={styles.cameraContainer} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.cameraContainer}>
        <View style={{ alignItems: "center", gap: Spacing.lg, padding: Spacing.xxl }}>
          <Ionicons name="camera-outline" size={64} color={Colors.textMuted} />
          <BodyText style={{ textAlign: "center" }}>
            Camera access is needed to scan your school's QR code.
          </BodyText>
          <Button label="Grant Camera Access" onPress={requestPermission} />
          <Button label="Back" variant="ghost" onPress={onBack} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.cameraContainer}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        {...({ barcodeScannerEnabled: true } as any)}
        onBarcodeScanned={scanned ? undefined : ({ data }) => {
          setScanned(true);
          // QR data may be a URL or a deep link
          let url = data;
          if (url.startsWith("sckoolsuite://connect?")) {
            const params = new URL(url).searchParams;
            url = params.get("host") ?? data;
          }
          onScanned(url);
        }}
      />
      {/* Overlay frame */}
      <View style={styles.qrOverlay}>
        <View style={styles.qrFrame} />
        <View style={styles.qrHint}>
          <BodyText style={{ color: Colors.white, textAlign: "center" }}>
            Point the camera at your school's QR code
          </BodyText>
          {error && <BodyText style={{ color: Colors.warningLight, textAlign: "center", marginTop: Spacing.sm }}>
            {error}
          </BodyText>}
          <Button
            label="Back"
            variant="ghost"
            onPress={onBack}
            style={{ marginTop: Spacing.lg }}
          />
        </View>
      </View>
    </View>
  );
}

// ── Method card ────────────────────────────────────────────────────────────

function MethodCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Card padded={false} style={styles.methodCard}>
      <Button
        label=""
        onPress={onPress}
        variant="ghost"
        fullWidth
        style={styles.methodButton}
      />
      <View style={styles.methodContent} pointerEvents="none">
        <View style={styles.methodIcon}>
          <Ionicons name={icon} size={28} color={Colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <BodyText style={{ fontWeight: FontWeight.semibold, fontSize: Typography.md }}>
            {title}
          </BodyText>
          <Caption style={{ marginTop: 2 }}>{description}</Caption>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1 },
  hero: {
    backgroundColor: Colors.primary,
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    alignItems: "center",
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.white + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  methods: {
    padding: Spacing.lg,
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  methodCard: {
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  methodButton: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 1,
  },
  methodContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
    width: "100%",
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoLight,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: Colors.black,
    alignItems: "center",
    justifyContent: "center",
  },
  qrOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 80,
  },
  qrFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: Colors.white,
    borderRadius: Radius.lg,
    backgroundColor: Colors.transparent,
  },
  qrHint: {
    alignItems: "center",
    gap: Spacing.sm,
  },
});
