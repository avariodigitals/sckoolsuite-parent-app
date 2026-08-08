/**
 * More screen — hub for secondary features:
 * Messages, Complaints, Change Requests, Documents, Surveys, Calendar, Profile, Settings
 */

import { View, StyleSheet, Pressable, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Alert } from "react-native";

import { ScreenHeader } from "@/components/screen-header";
import { Card, BodyText, Caption, Muted } from "@/components/ui";
import { useAuthStore } from "@/lib/auth-store";
import { useSchoolStore } from "@/lib/school-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { getInitials } from "@/lib/utils";

export default function MoreScreen() {
  const profile = useAuthStore((s) => s.profile);
  const logout = useAuthStore((s) => s.logout);
  const schoolInfo = useSchoolStore((s) => s.schoolInfo);
  const disconnect = useSchoolStore((s) => s.disconnect);

  function handleLogout() {
    Alert.alert("Sign Out?", "You will need to sign in again to access your account.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  }

  function handleSwitchSchool() {
    Alert.alert(
      "Switch School?",
      "You will be disconnected from this school.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          style: "destructive",
          onPress: async () => {
            await disconnect();
            await logout();
            router.replace("/discover");
          },
        },
      ],
    );
  }

  const menuItems = [
    { icon: "mail-outline" as const, title: "Messages", route: "/tabs/more/messages", color: Colors.info },
    { icon: "chatbubbles-outline" as const, title: "Complaints", route: "/tabs/more/complaints", color: Colors.warning },
    { icon: "create-outline" as const, title: "Change Requests", route: "/tabs/more/change-requests", color: Colors.accent },
    { icon: "document-text-outline" as const, title: "Documents", route: "/tabs/more/documents", color: Colors.success },
    { icon: "bar-chart-outline" as const, title: "Surveys", route: "/tabs/more/surveys", color: Colors.primary },
    { icon: "calendar-outline" as const, title: "Calendar", route: "/tabs/more/calendar", color: Colors.danger },
    { icon: "person-outline" as const, title: "Profile", route: "/tabs/more/profile", color: Colors.textSecondary },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScreenHeader title="More" showSwitcher={false} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* User card */}
        <Card style={styles.userCard}>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(profile?.name ?? "P")}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{profile?.name ?? "Parent"}</Text>
              <Text style={styles.userEmail}>{profile?.email ?? ""}</Text>
              {profile?.phone && <Text style={styles.userPhone}>{profile.phone}</Text>}
            </View>
          </View>
        </Card>

        {/* Menu items */}
        <View style={styles.menuGroup}>
          {menuItems.map((item, i) => (
            <Pressable
              key={item.route}
              style={({ pressed }) => [
                styles.menuItem,
                i === 0 && styles.menuItemFirst,
                pressed && styles.menuItemPressed,
              ]}
              onPress={() => router.push(item.route as any)}
            >
              <View style={[styles.menuIcon, { backgroundColor: item.color + "20" }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={styles.menuLabel}>{item.title}</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          ))}
        </View>

        {/* School info */}
        <Card style={styles.schoolCard}>
          <Muted>Connected School</Muted>
          <Text style={styles.schoolName}>{schoolInfo?.schoolName ?? "Unknown"}</Text>
          {schoolInfo && (
            <View style={styles.flagsRow}>
              {schoolInfo.featureFlags.safepickup && <FlagChip label="SafePickup" />}
              {schoolInfo.featureFlags.bookshop && <FlagChip label="Bookshop" />}
              {schoolInfo.featureFlags.lms && <FlagChip label="LMS" />}
            </View>
          )}
        </Card>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable style={styles.actionBtn} onPress={handleSwitchSchool}>
            <Ionicons name="swap-horizontal-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.actionLabel}>Switch School</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, styles.dangerAction]} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={[styles.actionLabel, { color: Colors.danger }]}>Sign Out</Text>
          </Pressable>
        </View>

        <Text style={styles.version}>SckoolSuite v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function FlagChip({ label }: { label: string }) {
  return (
    <View style={styles.flagChip}>
      <Text style={styles.flagChipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, gap: Spacing.lg },
  userCard: { flexDirection: "row", alignItems: "center" },
  userRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white },
  userName: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text },
  userEmail: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  userPhone: { fontSize: Typography.sm, color: Colors.textMuted, marginTop: 1 },
  menuGroup: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuItemFirst: {},
  menuItemPressed: { backgroundColor: Colors.border + "40" },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: { flex: 1, fontSize: Typography.base, fontWeight: FontWeight.medium, color: Colors.text },
  schoolCard: {},
  schoolName: { fontSize: Typography.md, fontWeight: FontWeight.semibold, color: Colors.text, marginTop: 4 },
  flagsRow: { flexDirection: "row", gap: Spacing.xs, marginTop: Spacing.sm, flexWrap: "wrap" },
  flagChip: {
    backgroundColor: Colors.infoLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  flagChipText: { fontSize: Typography.xs, fontWeight: FontWeight.semibold, color: Colors.info },
  actions: { gap: Spacing.sm },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dangerAction: { borderColor: Colors.danger + "40" },
  actionLabel: { fontSize: Typography.base, fontWeight: FontWeight.medium, color: Colors.textSecondary },
  version: { textAlign: "center", fontSize: Typography.xs, color: Colors.textMuted, marginTop: Spacing.md },
});
