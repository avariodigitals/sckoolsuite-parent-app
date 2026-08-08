/**
 * Calendar screen — school events and holidays.
 */

import { View, StyleSheet, ScrollView, Text, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Card, BodyText, Caption, Muted, Badge, LoadingSpinner, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { Colors, Spacing, Typography, FontWeight } from "@/constants/theme";
import { formatDate } from "@/lib/utils";

export default function CalendarScreen() {
  const eventsQuery = useQuery({
    queryKey: ["parent-calendar"],
    queryFn: () => api.get<any>("/api/calendar"),
  });

  const events = eventsQuery.data?.events ?? [];

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={eventsQuery.isFetching} onRefresh={() => eventsQuery.refetch()} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        {eventsQuery.isLoading ? (
          <LoadingSpinner label="Loading calendar..." />
        ) : events.length > 0 ? (
          <View style={styles.list}>
            {events.map((e: any) => (
              <Card key={e.id}>
                <View style={styles.eventRow}>
                  <View style={[styles.eventIcon, { backgroundColor: (e.isHoliday ? Colors.danger : Colors.info) + "20" }]}>
                    <Ionicons
                      name={e.isHoliday ? "close-circle-outline" : "calendar-outline"}
                      size={24}
                      color={e.isHoliday ? Colors.danger : Colors.info}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>{e.title}</Text>
                    {e.description && <Caption style={{ marginTop: 2 }}>{e.description}</Caption>}
                    <View style={styles.eventMeta}>
                      <Muted>{formatDate(e.startDate)}</Muted>
                      {e.endDate && <Muted> - {formatDate(e.endDate)}</Muted>}
                    </View>
                    <View style={styles.eventBadges}>
                      <Badge label={e.eventType ?? "Event"} color={e.isHoliday ? "danger" : "info"} />
                      {e.isHoliday && <Badge label="Holiday" color="danger" />}
                    </View>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="calendar-outline" size={48} color={Colors.textMuted} />}
            title="No Events"
            message="School events and holidays will appear here."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.lg },
  list: { gap: Spacing.md },
  eventRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md },
  eventIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  eventTitle: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text },
  eventMeta: { flexDirection: "row", marginTop: Spacing.xs },
  eventBadges: { flexDirection: "row", gap: Spacing.xs, marginTop: Spacing.sm },
});
