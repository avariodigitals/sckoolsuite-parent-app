/**
 * Screen header — consistent header with school branding and child switcher.
 */

import { View, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useSchoolStore } from "@/lib/school-store";
import { ChildSwitcher } from "@/components/child-switcher";
import { Colors, Spacing, Typography, FontWeight } from "@/constants/theme";

export function ScreenHeader({ title, showSwitcher = true }: { title: string; showSwitcher?: boolean }) {
  const insets = useSafeAreaInsets();
  const schoolInfo = useSchoolStore((s) => s.schoolInfo);

  return (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.schoolName}>{schoolInfo?.schoolName ?? "SckoolSuite"}</Text>
          <Text style={styles.screenTitle}>{title}</Text>
        </View>
        {showSwitcher && <ChildSwitcher />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.primary,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  schoolName: {
    fontSize: Typography.xs,
    color: Colors.white + "99",
    fontWeight: FontWeight.medium,
  },
  screenTitle: {
    fontSize: Typography.xl,
    color: Colors.white,
    fontWeight: FontWeight.bold,
    marginTop: 2,
  },
});
