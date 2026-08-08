/**
 * Academics screen — hub for academic features:
 * Timetable, Attendance, Results, LMS, Calendar
 */

import { useState, useMemo, type ReactNode } from "react";
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";

import { ScreenHeader } from "@/components/screen-header";
import { Card, Button, Caption, Muted, Badge, LoadingSpinner, EmptyState } from "@/components/ui";
import { api, ApiClientError } from "@/lib/api";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { formatDate, formatTime } from "@/lib/utils";
import type {
  TimetableResponse,
  AttendanceNotifyResponse,
  CalendarEvent,
  ResultSummary,
  LMSAssignment,
} from "@/types/api";

// ── Section helpers ────────────────────────────────────────────────────────

function SectionHeader({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon as any} size={20} color={Colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {action}
    </View>
  );
}

function ErrorRow({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorRow}>
      <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}

// ── Timetable section ──────────────────────────────────────────────────────

type TimetableEntry = {
  subject?: string;
  subjectName?: string;
  teacher?: string;
  teacherName?: string;
  startTime?: string;
  endTime?: string;
  start?: string;
  end?: string;
  time?: string;
  room?: string;
  venue?: string;
  day?: string;
  dayName?: string;
};

function TimetableSection({ studentId }: { studentId: number }) {
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("daily");
  const [selectedDay, setSelectedDay] = useState(0); // index into days

  const { data, isLoading, isError, error, refetch } = useQuery<TimetableResponse>({
    queryKey: ["timetable", studentId],
    queryFn: () => api.get<TimetableResponse>(`/api/parent/timetable?studentId=${studentId}`),
    enabled: !!studentId,
  });

  const activeTimetable = useMemo(() => {
    if (!data?.timetables) return null;
    return data.timetables.find((t) => t.studentId === studentId) ?? data.timetables[0] ?? null;
  }, [data, studentId]);

  const days = data?.days ?? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  // timetables from API can be either an array of entries or a map of day -> entries
  const dayEntries = useMemo<TimetableEntry[]>(() => {
    if (!activeTimetable?.timetables) return [];
    const tt = activeTimetable.timetables;

    // If it's an array, filter/group by day
    if (Array.isArray(tt)) {
      const entries = tt as TimetableEntry[];
      if (viewMode === "daily") {
        const dayName = days[selectedDay]?.toLowerCase();
        return entries.filter(
          (e) =>
            e.day?.toLowerCase() === dayName ||
            e.dayName?.toLowerCase() === dayName,
        );
      }
      return entries;
    }

    // If it's an object (map of day -> entries)
    if (typeof tt === "object" && !Array.isArray(tt)) {
      const dayName = days[selectedDay];
      const dayKey = Object.keys(tt).find(
        (k) => k.toLowerCase() === dayName?.toLowerCase(),
      );
      if (dayKey) return (tt as Record<string, TimetableEntry[]>)[dayKey];
      // If no day match, return all flattened
      return Object.values(tt).flat() as TimetableEntry[];
    }

    return [];
  }, [activeTimetable, viewMode, selectedDay, days]);

  const getStart = (e: TimetableEntry) => e.startTime ?? e.start;
  const getEnd = (e: TimetableEntry) => e.endTime ?? e.end;
  const getSubject = (e: TimetableEntry) => e.subject ?? e.subjectName ?? "—";
  const getTeacher = (e: TimetableEntry) => e.teacher ?? e.teacherName;
  const getRoom = (e: TimetableEntry) => e.room ?? e.venue;

  return (
    <Card style={styles.sectionCard}>
      <SectionHeader
        icon="time-outline"
        title="Timetable"
        subtitle={activeTimetable ? `${activeTimetable.className ?? ""} ${activeTimetable.armName ?? ""}`.trim() : undefined}
        action={
          <View style={styles.viewToggle}>
            <Pressable
              style={[styles.toggleBtn, viewMode === "daily" && styles.toggleBtnActive]}
              onPress={() => setViewMode("daily")}
            >
              <Text style={[styles.toggleText, viewMode === "daily" && styles.toggleTextActive]}>Daily</Text>
            </Pressable>
            <Pressable
              style={[styles.toggleBtn, viewMode === "weekly" && styles.toggleBtnActive]}
              onPress={() => setViewMode("weekly")}
            >
              <Text style={[styles.toggleText, viewMode === "weekly" && styles.toggleTextActive]}>Weekly</Text>
            </Pressable>
          </View>
        }
      />

      {isLoading ? (
        <LoadingSpinner label="Loading timetable…" />
      ) : isError ? (
        <ErrorRow
          message={error instanceof ApiClientError ? error.message : "Failed to load timetable"}
          onRetry={() => refetch()}
        />
      ) : !activeTimetable || dayEntries.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="calendar-outline" size={40} color={Colors.textMuted} />}
          title="No Timetable"
          message="There is no timetable published for this class yet."
        />
      ) : (
        <>
          {/* Day selector (daily view) */}
          {viewMode === "daily" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.daySelector}
              contentContainerStyle={styles.daySelectorContent}
            >
              {days.map((day, i) => (
                <Pressable
                  key={day}
                  style={[styles.dayChip, i === selectedDay && styles.dayChipActive]}
                  onPress={() => setSelectedDay(i)}
                >
                  <Text style={[styles.dayChipText, i === selectedDay && styles.dayChipTextActive]}>
                    {day.slice(0, 3)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {/* Entries */}
          <View style={styles.entryList}>
            {dayEntries.map((entry, i) => {
              const start = getStart(entry);
              const end = getEnd(entry);
              const teacher = getTeacher(entry);
              const room = getRoom(entry);
              return (
                <View key={i} style={styles.entryRow}>
                  <View style={styles.entryTime}>
                    <Text style={styles.entryTimeText}>{start ? formatTime(start) : "—"}</Text>
                    <Text style={styles.entryTimeEnd}>{end ? formatTime(end) : ""}</Text>
                  </View>
                  <View style={styles.entryDivider} />
                  <View style={styles.entryBody}>
                    <Text style={styles.entrySubject}>{getSubject(entry)}</Text>
                    <View style={styles.entryMetaRow}>
                      {teacher ? (
                        <View style={styles.entryMetaItem}>
                          <Ionicons name="person-outline" size={12} color={Colors.textMuted} />
                          <Text style={styles.entryMetaText}>{teacher}</Text>
                        </View>
                      ) : null}
                      {room ? (
                        <View style={styles.entryMetaItem}>
                          <Ionicons name="location-outline" size={12} color={Colors.textMuted} />
                          <Text style={styles.entryMetaText}>{room}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
    </Card>
  );
}

// ── Attendance section ─────────────────────────────────────────────────────

function AttendanceSection({ studentId }: { studentId: number }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation<AttendanceNotifyResponse, Error, void>({
    mutationFn: () =>
      api.post<AttendanceNotifyResponse>("/api/parent/attendance-notify", {
        studentId,
        date: date.toISOString().split("T")[0],
        reason: reason.trim(),
        notes: notes.trim(),
      }),
    onSuccess: (res) => {
      Alert.alert("Sent", res.message || "Absence notification sent to the school.");
      setModalOpen(false);
      setReason("");
      setNotes("");
      setDate(new Date());
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : "Failed to send notification. Please try again.";
      Alert.alert("Error", msg);
    },
  });

  function handleSubmit() {
    if (!reason.trim()) {
      Alert.alert("Reason Required", "Please enter a reason for the absence.");
      return;
    }
    mutation.mutate();
  }

  function formatDateDisplay(d: Date) {
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  return (
    <Card style={styles.sectionCard}>
      <SectionHeader
        icon="checkmark-done-outline"
        title="Attendance"
        subtitle="Notify the school about an absence"
      />

      <Pressable
        style={({ pressed }) => [styles.notifyBtn, pressed && styles.notifyBtnPressed]}
        onPress={() => setModalOpen(true)}
      >
        <Ionicons name="notifications-outline" size={20} color={Colors.white} />
        <Text style={styles.notifyBtnText}>Notify Absence</Text>
      </Pressable>

      {/* Modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setModalOpen(false)}>
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notify Absence</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={Colors.textMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              {/* Date */}
              <Text style={styles.inputLabel}>Date of Absence</Text>
              <Pressable style={styles.dateField} onPress={() => setShowDatePicker((v) => !v)}>
                <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                <Text style={styles.dateText}>{formatDateDisplay(date)}</Text>
                <Ionicons name={showDatePicker ? "chevron-up" : "chevron-down"} size={18} color={Colors.textMuted} />
              </Pressable>

              {showDatePicker && (
                <View style={styles.datePickerWrap}>
                  {/* Day picker — broad compatibility, no native module dependency */}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.datePickerScroll}>
                    {Array.from({ length: 14 }).map((_, i) => {
                      const d = new Date();
                      d.setDate(d.getDate() - 3 + i);
                      const isSelected = d.toDateString() === date.toDateString();
                      return (
                        <Pressable
                          key={i}
                          style={[styles.datePickDay, isSelected && styles.datePickDayActive]}
                          onPress={() => {
                            setDate(d);
                            setShowDatePicker(false);
                          }}
                        >
                          <Text style={[styles.datePickDayName, isSelected && styles.datePickDayTextActive]}>
                            {d.toLocaleDateString("en-GB", { weekday: "short" })}
                          </Text>
                          <Text style={[styles.datePickDayNum, isSelected && styles.datePickDayTextActive]}>
                            {d.getDate()}
                          </Text>
                          <Text style={[styles.datePickDayMon, isSelected && styles.datePickDayTextActive]}>
                            {d.toLocaleDateString("en-GB", { month: "short" })}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Reason */}
              <Text style={styles.inputLabel}>Reason</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Illness, family emergency…"
                placeholderTextColor={Colors.textMuted}
                value={reason}
                onChangeText={setReason}
              />

              {/* Notes */}
              <Text style={styles.inputLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Additional details for the school…"
                placeholderTextColor={Colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setModalOpen(false)}
                  style={styles.modalCancelBtn}
                />
                <Button
                  label="Send Notification"
                  onPress={handleSubmit}
                  loading={mutation.isPending}
                  style={styles.modalSubmitBtn}
                />
              </View>
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </Card>
  );
}

// ── Results section ────────────────────────────────────────────────────────

function ResultsSection({ studentId }: { studentId: number }) {
  const { data, isLoading, isError } = useQuery<ResultSummary[]>({
    queryKey: ["results", studentId],
    queryFn: () => api.get<ResultSummary[]>(`/api/parent/results?studentId=${studentId}`),
    enabled: !!studentId,
    retry: 1,
  });

  return (
    <Card style={styles.sectionCard}>
      <SectionHeader
        icon="trophy-outline"
        title="Results"
        subtitle="Exam and assessment results"
      />

      {isLoading ? (
        <LoadingSpinner label="Loading results…" />
      ) : isError ? (
        <View style={styles.placeholderBody}>
          <View style={styles.placeholderIcon}>
            <Ionicons name="trophy-outline" size={36} color={Colors.warning} />
          </View>
          <Text style={styles.placeholderTitle}>Results Coming Soon</Text>
          <Text style={styles.placeholderText}>
            We're putting the finishing touches on the results viewer. Published results will appear here.
          </Text>
        </View>
      ) : data && data.length > 0 ? (
        <View style={styles.resultsList}>
          {data.map((r) => (
            <View key={r.id} style={styles.resultRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultSession}>{r.sessionName} — {r.termName}</Text>
                {r.className ? <Caption>{r.className}</Caption> : null}
              </View>
              <View style={styles.resultScore}>
                <Text style={styles.resultScoreText}>{r.overallScore}%</Text>
                {r.overallGrade ? <Badge label={r.overallGrade} color="info" /> : null}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={<Ionicons name="trophy-outline" size={40} color={Colors.textMuted} />}
          title="No Results Published"
          message="Results will appear here once they are published by the school."
        />
      )}
    </Card>
  );
}

// ── LMS section ────────────────────────────────────────────────────────────

function LMSSection({ studentId }: { studentId: number }) {
  const { data, isLoading, isError } = useQuery<LMSAssignment[]>({
    queryKey: ["lms-assignments", studentId],
    queryFn: () => api.get<LMSAssignment[]>(`/api/parent/lms/assignments?studentId=${studentId}`),
    enabled: !!studentId,
    retry: 1,
  });

  return (
    <Card style={styles.sectionCard}>
      <SectionHeader
        icon="book-outline"
        title="LMS"
        subtitle="Assignments & learning materials"
      />

      {isLoading ? (
        <LoadingSpinner label="Loading assignments…" />
      ) : isError || !data || data.length === 0 ? (
        <View style={styles.placeholderBody}>
          <View style={styles.placeholderIcon}>
            <Ionicons name="book-outline" size={36} color={Colors.accent} />
          </View>
          <Text style={styles.placeholderTitle}>No Assignments</Text>
          <Text style={styles.placeholderText}>
            Assignments and learning materials will appear here when published by teachers.
          </Text>
        </View>
      ) : (
        <View style={styles.entryList}>
          {data.map((a) => {
            const statusLower = a.status.toLowerCase();
            const badgeColor: "success" | "danger" | "warning" =
              statusLower === "submitted" ? "success" : statusLower === "overdue" ? "danger" : "warning";
            return (
              <View key={a.id} style={styles.assignmentRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.assignmentTitle}>{a.title}</Text>
                  <View style={styles.entryMetaRow}>
                    <View style={styles.entryMetaItem}>
                      <Ionicons name="school-outline" size={12} color={Colors.textMuted} />
                      <Text style={styles.entryMetaText}>{a.subjectName}</Text>
                    </View>
                    {a.dueDate ? (
                      <View style={styles.entryMetaItem}>
                        <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                        <Text style={styles.entryMetaText}>Due {formatDate(a.dueDate)}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <Badge label={a.status} color={badgeColor} />
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

// ── Calendar section ───────────────────────────────────────────────────────

function CalendarSection({ studentId }: { studentId: number }) {
  const { data, isLoading, isError, error, refetch } = useQuery<CalendarEvent[]>({
    queryKey: ["calendar-events", studentId],
    queryFn: () => api.get<CalendarEvent[]>(`/api/parent/calendar?studentId=${studentId}`),
    enabled: !!studentId,
  });

  const upcoming = useMemo(() => {
    if (!data) return [];
    const now = Date.now();
    return data
      .filter((e) => new Date(e.startDate).getTime() >= now - 86400000)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 5);
  }, [data]);

  return (
    <Card style={styles.sectionCard}>
      <SectionHeader icon="calendar-outline" title="Calendar" subtitle="Upcoming events" />

      {isLoading ? (
        <LoadingSpinner label="Loading events…" />
      ) : isError ? (
        <ErrorRow
          message={error instanceof ApiClientError ? error.message : "Failed to load calendar"}
          onRetry={() => refetch()}
        />
      ) : upcoming.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="calendar-outline" size={40} color={Colors.textMuted} />}
          title="No Upcoming Events"
          message="School events and holidays will appear here."
        />
      ) : (
        <View style={styles.entryList}>
          {upcoming.map((event) => {
            const eventDate = new Date(event.startDate);
            return (
              <View key={event.id} style={styles.calendarRow}>
                <View style={[styles.calendarDateBox, event.isHoliday && styles.calendarDateBoxHoliday]}>
                  <Text style={[styles.calendarDateDay, event.isHoliday && styles.calendarDateTextHoliday]}>
                    {eventDate.getDate()}
                  </Text>
                  <Text style={[styles.calendarDateMonth, event.isHoliday && styles.calendarDateTextHoliday]}>
                    {eventDate.toLocaleDateString("en-GB", { month: "short" })}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.calendarTitle}>{event.title}</Text>
                  <View style={styles.entryMetaRow}>
                    <View style={styles.entryMetaItem}>
                      <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                      <Text style={styles.entryMetaText}>{formatDate(event.startDate)}</Text>
                    </View>
                    {event.eventType ? (
                      <Badge
                        label={event.isHoliday ? "Holiday" : event.eventType}
                        color={event.isHoliday ? "danger" : "info"}
                      />
                    ) : null}
                  </View>
                  {event.description ? (
                    <Text style={styles.calendarDesc} numberOfLines={2}>
                      {event.description}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

// ── Main screen ────────────────────────────────────────────────────────────

export default function AcademicsScreen() {
  const activeChild = useChildStore((s) => s.activeChild);
  const [refreshing, setRefreshing] = useState(false);

  function handleRefresh() {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }

  if (!activeChild) {
    return (
      <SafeAreaView style={styles.container} edges={["bottom"]}>
        <ScreenHeader title="Academics" />
        <EmptyState
          icon={<Ionicons name="school-outline" size={48} color={Colors.textMuted} />}
          title="No Child Selected"
          message="Please select a child to view their academic information."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScreenHeader title="Academics" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.primary} />}
      >
        {/* Active child banner */}
        <View style={styles.childBanner}>
          <View style={styles.childBannerIcon}>
            <Ionicons name="school-outline" size={18} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.childBannerName}>{activeChild.name}</Text>
            {activeChild.className ? <Text style={styles.childBannerClass}>{activeChild.className}</Text> : null}
          </View>
        </View>

        <TimetableSection studentId={activeChild.id} />
        <AttendanceSection studentId={activeChild.id} />
        <ResultsSection studentId={activeChild.id} />
        <LMSSection studentId={activeChild.id} />
        <CalendarSection studentId={activeChild.id} />

        <View style={styles.footer}>
          <Muted>Academic information is published by the school.</Muted>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

// Small shadow for the active toggle button
const ShadowsSmall = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 1,
  elevation: 1,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },

  // Child banner
  childBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  childBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.infoLight,
    alignItems: "center",
    justifyContent: "center",
  },
  childBannerName: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  childBannerClass: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },

  // Section
  sectionCard: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: Typography.md,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // View toggle
  viewToggle: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    padding: 2,
  },
  toggleBtn: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
  },
  toggleBtnActive: {
    backgroundColor: Colors.surface,
    ...ShadowsSmall,
  },
  toggleText: {
    fontSize: Typography.xs,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  toggleTextActive: {
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  // Day selector
  daySelector: {
    marginHorizontal: -Spacing.xs,
  },
  daySelectorContent: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  dayChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 52,
    alignItems: "center",
  },
  dayChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayChipText: {
    fontSize: Typography.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  dayChipTextActive: {
    color: Colors.white,
  },

  // Timetable entries
  entryList: {
    gap: Spacing.sm,
  },
  entryRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Spacing.md,
  },
  entryTime: {
    width: 52,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    paddingTop: Spacing.xs,
  },
  entryTimeText: {
    fontSize: Typography.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  entryTimeEnd: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  entryDivider: {
    width: 3,
    backgroundColor: Colors.infoLight,
    borderRadius: 2,
  },
  entryBody: {
    flex: 1,
    paddingBottom: Spacing.sm,
  },
  entrySubject: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  entryMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  entryMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  entryMetaText: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },

  // Attendance
  notifyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  notifyBtnPressed: {
    opacity: 0.85,
  },
  notifyBtnText: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "85%",
    paddingBottom: Spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: Typography.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  modalBody: {
    padding: Spacing.lg,
  },
  inputLabel: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
  },
  dateText: {
    flex: 1,
    fontSize: Typography.base,
    color: Colors.text,
    fontWeight: FontWeight.medium,
  },
  datePickerWrap: {
    marginTop: Spacing.sm,
  },
  datePickerScroll: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  datePickDay: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    minWidth: 56,
  },
  datePickDayActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  datePickDayName: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.semibold,
  },
  datePickDayNum: {
    fontSize: Typography.lg,
    color: Colors.text,
    fontWeight: FontWeight.bold,
    marginTop: 2,
  },
  datePickDayMon: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  datePickDayTextActive: {
    color: Colors.white,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: Colors.text,
    backgroundColor: Colors.background,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: "top",
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  modalCancelBtn: {
    flex: 1,
  },
  modalSubmitBtn: {
    flex: 2,
  },

  // Placeholder (results / LMS)
  placeholderBody: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  placeholderIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  placeholderTitle: {
    fontSize: Typography.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  placeholderText: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },

  // Results
  resultsList: {
    gap: Spacing.md,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  resultSession: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  resultScore: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  resultScoreText: {
    fontSize: Typography.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },

  // Assignments
  assignmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  assignmentTitle: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },

  // Calendar
  calendarRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  calendarDateBox: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.infoLight,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
  },
  calendarDateBoxHoliday: {
    backgroundColor: Colors.dangerLight,
  },
  calendarDateDay: {
    fontSize: Typography.lg,
    fontWeight: FontWeight.bold,
    color: Colors.info,
  },
  calendarDateMonth: {
    fontSize: Typography.xs,
    color: Colors.info,
    fontWeight: FontWeight.semibold,
    textTransform: "uppercase",
  },
  calendarDateTextHoliday: {
    color: Colors.danger,
  },
  calendarTitle: {
    fontSize: Typography.base,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  calendarDesc: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    lineHeight: 18,
  },

  // Error
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.danger,
  },
  retryText: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },

  // Footer
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
});
