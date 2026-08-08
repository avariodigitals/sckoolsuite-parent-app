/**
 * Home/Dashboard screen — welcome, quick actions, recent activity.
 */

import { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Text,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { ScreenHeader } from "@/components/screen-header";
import {
  Card,
  Button,
  BodyText,
  Caption,
  Muted,
  Badge,
  LoadingSpinner,
  EmptyState,
  Divider,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { formatMoney, timeAgo, getInitials } from "@/lib/utils";
import type { Message, BookshopResponse } from "@/types/api";

interface QuickAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { label: "Timetable", icon: "calendar-outline", color: "#4F46E5", route: "/tabs/academics" },
  { label: "Attendance", icon: "checkmark-done-outline", color: "#0EA5E9", route: "/tabs/academics" },
  { label: "Bills", icon: "receipt-outline", color: "#F59E0B", route: "/tabs/finance" },
  { label: "Bookshop", icon: "book-outline", color: "#10B981", route: "/tabs/finance" },
  { label: "SafePickup", icon: "shield-checkmark-outline", color: "#8B5CF6", route: "/tabs/safepickup" },
  { label: "Messages", icon: "chatbubbles-outline", color: "#EC4899", route: "/tabs/more/messages" },
  { label: "Results", icon: "school-outline", color: "#EF4444", route: "/tabs/academics" },
  { label: "Calendar", icon: "calendar-number-outline", color: "#14B8A6", route: "/tabs/more/calendar" },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const activeChild = useChildStore((s) => s.activeChild);

  const messagesQuery = useQuery({
    queryKey: ["parent-messages"],
    queryFn: () => api.get<Message[]>("/api/parent/messages"),
  });

  const bookshopQuery = useQuery({
    queryKey: ["parent-bookshop"],
    queryFn: () => api.get<BookshopResponse>("/api/parent/bookshop"),
  });

  const refreshing = messagesQuery.isFetching || bookshopQuery.isFetching;

  const recentMessages = (messagesQuery.data ?? []).slice(0, 3);
  const recentBookshop = (bookshopQuery.data?.assignments ?? []).slice(0, 3);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScreenHeader title="Home" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { messagesQuery.refetch(); bookshopQuery.refetch(); }} colors={[Colors.primary]} />
        }
      >
        {/* Welcome card */}
        <Card style={styles.welcomeCard}>
          <View style={styles.welcomeRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {activeChild ? getInitials(activeChild.name) : "?"}
              </Text>
            </View>
            <View style={styles.welcomeInfo}>
              <Caption>{getGreeting()}</Caption>
              <Text style={styles.welcomeName}>
                {activeChild ? activeChild.name : "Welcome"}
              </Text>
              {activeChild?.className && (
                <Badge label={activeChild.className} color="info" />
              )}
            </View>
          </View>
        </Card>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionGrid}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.label}
              style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}
              onPress={() => router.push(action.route as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: action.color + "20" }]}>
                <Ionicons name={action.icon} size={24} color={action.color} />
              </View>
              <Text style={styles.quickActionLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Recent messages */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Messages</Text>
          <Pressable onPress={() => router.push("/tabs/more/messages" as any)}>
            <Text style={styles.seeAll}>See All</Text>
          </Pressable>
        </View>
        {messagesQuery.isLoading ? (
          <LoadingSpinner label="Loading messages..." />
        ) : recentMessages.length > 0 ? (
          <Card>
            {recentMessages.map((msg, i) => (
              <View key={msg.id}>
                {i > 0 && <Divider />}
                <View style={styles.messageRow}>
                  <View style={styles.messageIcon}>
                    <Ionicons name="mail-outline" size={18} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.messageSubject} numberOfLines={1}>{msg.subject}</Text>
                    <Caption numberOfLines={1}>{msg.message}</Caption>
                    <Muted style={{ marginTop: 2 }}>{timeAgo(msg.createdAt)}</Muted>
                  </View>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={<Ionicons name="chatbubbles-outline" size={40} color={Colors.textMuted} />}
              title="No Messages"
              message="Messages from your school will appear here."
            />
          </Card>
        )}

        {/* Recent bookshop */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Bookshop</Text>
          <Pressable onPress={() => router.push("/tabs/finance" as any)}>
            <Text style={styles.seeAll}>See All</Text>
          </Pressable>
        </View>
        {bookshopQuery.isLoading ? (
          <LoadingSpinner label="Loading bookshop..." />
        ) : recentBookshop.length > 0 ? (
          <Card>
            {recentBookshop.map((item, i) => (
              <View key={item.id}>
                {i > 0 && <Divider />}
                <View style={styles.bookshopRow}>
                  <View style={styles.bookshopIcon}>
                    <Ionicons name="book-outline" size={18} color={Colors.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bookshopTitle} numberOfLines={1}>{item.itemName}</Text>
                    <Caption numberOfLines={1}>{item.studentName} - {item.categoryName}</Caption>
                  </View>
                  <View style={styles.bookshopRight}>
                    <Text style={styles.bookshopPrice}>{formatMoney(item.total)}</Text>
                    <Badge label={item.isPaid ? "Paid" : "Unpaid"} color={item.isPaid ? "success" : "warning"} />
                  </View>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={<Ionicons name="book-outline" size={40} color={Colors.textMuted} />}
              title="No Bookshop Items"
              message="Bookshop items assigned to your children will appear here."
            />
          </Card>
        )}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.lg },
  welcomeCard: { marginBottom: Spacing.lg },
  welcomeRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white },
  welcomeInfo: { flex: 1, gap: Spacing.xs },
  welcomeName: { fontSize: Typography.xl, fontWeight: FontWeight.bold, color: Colors.text },
  sectionTitle: {
    fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text,
    marginBottom: Spacing.sm, marginTop: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: Spacing.sm, marginTop: Spacing.lg,
  },
  seeAll: { fontSize: Typography.sm, fontWeight: FontWeight.semibold, color: Colors.primary },
  quickActionGrid: {
    flexDirection: "row", flexWrap: "wrap", marginHorizontal: -Spacing.xs,
  },
  quickAction: {
    width: "25%", alignItems: "center", paddingVertical: Spacing.sm,
  },
  quickActionPressed: { opacity: 0.6 },
  quickActionIcon: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  quickActionLabel: {
    fontSize: Typography.xs, color: Colors.textSecondary, textAlign: "center",
  },
  messageRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingVertical: Spacing.xs },
  messageIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.primary + "15",
    alignItems: "center", justifyContent: "center",
  },
  messageSubject: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text },
  bookshopRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingVertical: Spacing.xs },
  bookshopIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.success + "15",
    alignItems: "center", justifyContent: "center",
  },
  bookshopTitle: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text },
  bookshopRight: { alignItems: "flex-end", gap: Spacing.xs },
  bookshopPrice: { fontSize: Typography.sm, fontWeight: FontWeight.bold, color: Colors.text },
});
