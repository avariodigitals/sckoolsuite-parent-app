/**
 * Complaints screen — submit and track complaints.
 */

import { useState } from "react";
import { View, StyleSheet, ScrollView, Text, TextInput, Modal, Pressable, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Card, Button, BodyText, Caption, Muted, Badge, LoadingSpinner, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { formatDate } from "@/lib/utils";
import type { Complaint, ComplaintCreateResponse } from "@/types/api";

const CATEGORIES = ["Academic", "Financial", "Staff", "Facility", "Safety", "Other"];

export default function ComplaintsScreen() {
  const [showCompose, setShowCompose] = useState(false);
  const queryClient = useQueryClient();

  const complaintsQuery = useQuery({
    queryKey: ["parent-complaints"],
    queryFn: () => api.get<Complaint[]>("/api/parent/complaints"),
  });

  const submitMut = useMutation({
    mutationFn: (body: any) => api.post<ComplaintCreateResponse>("/api/parent/complaints", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parent-complaints"] });
      setShowCompose(false);
    },
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to submit complaint."),
  });

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={complaintsQuery.isFetching} onRefresh={() => complaintsQuery.refetch()} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        <Button label="New Complaint" onPress={() => setShowCompose(true)} fullWidth style={{ marginBottom: Spacing.lg }} />

        {complaintsQuery.isLoading ? (
          <LoadingSpinner label="Loading complaints..." />
        ) : complaintsQuery.data?.length ? (
          <View style={styles.list}>
            {complaintsQuery.data.map((c) => (
              <Card key={c.id}>
                <View style={styles.complaintHeader}>
                  <Badge label={c.category} color="info" />
                  <Badge
                    label={c.status}
                    color={c.status === "RESOLVED" ? "success" : c.status === "REJECTED" ? "danger" : "warning"}
                  />
                </View>
                <Text style={styles.complaintSubject}>{c.subject}</Text>
                <Caption style={{ marginTop: Spacing.xs }}>{c.complaint}</Caption>
                {c.resolutionNote && (
                  <View style={styles.resolutionBox}>
                    <Text style={styles.resolutionLabel}>Resolution:</Text>
                    <Caption>{c.resolutionNote}</Caption>
                  </View>
                )}
                <Muted style={{ marginTop: Spacing.sm }}>{formatDate(c.createdAt)}</Muted>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="chatbubbles-outline" size={48} color={Colors.textMuted} />}
            title="No Complaints"
            message="Complaints you submit to the school will appear here."
          />
        )}
      </ScrollView>

      <ComplaintModal
        visible={showCompose}
        onClose={() => setShowCompose(false)}
        onSubmit={(data: any) => submitMut.mutate(data)}
        loading={submitMut.isPending}
      />
    </SafeAreaView>
  );
}

function ComplaintModal({ visible, onClose, onSubmit, loading }: any) {
  const [category, setCategory] = useState("Academic");
  const [subject, setSubject] = useState("");
  const [complaint, setComplaint] = useState("");

  function handleSubmit() {
    if (!subject.trim() || !complaint.trim()) {
      Alert.alert("Missing Info", "Please enter a subject and complaint details.");
      return;
    }
    onSubmit({ category, subject: subject.trim(), complaint: complaint.trim() });
    setSubject(""); setComplaint("");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Complaint</Text>
            <Pressable onPress={onClose}><Ionicons name="close" size={24} color={Colors.textMuted} /></Pressable>
          </View>
          <View style={styles.modalBody}>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Category</Text>
              <View style={styles.categoryRow}>
                {CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat}
                    style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.categoryChipText, category === cat && styles.categoryChipTextActive]}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Subject</Text>
              <TextInput style={styles.modalInput} value={subject} onChangeText={setSubject} placeholder="Brief subject" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Details</Text>
              <TextInput style={[styles.modalInput, styles.modalInputMultiline]} value={complaint} onChangeText={setComplaint} placeholder="Describe your complaint..." placeholderTextColor={Colors.textMuted} multiline numberOfLines={5} />
            </View>
            <Button label="Submit Complaint" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.lg },
  list: { gap: Spacing.md },
  complaintHeader: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.sm },
  complaintSubject: { fontSize: Typography.md, fontWeight: FontWeight.semibold, color: Colors.text, marginTop: Spacing.sm },
  resolutionBox: { backgroundColor: Colors.successLight, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.sm },
  resolutionLabel: { fontSize: Typography.xs, fontWeight: FontWeight.bold, color: Colors.success, marginBottom: Spacing.xs },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text },
  modalBody: { padding: Spacing.lg },
  modalField: { marginBottom: Spacing.lg },
  modalFieldLabel: { fontSize: Typography.sm, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: Spacing.xs },
  modalInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: Typography.base, color: Colors.text, backgroundColor: Colors.background },
  modalInputMultiline: { minHeight: 120, textAlignVertical: "top" },
  categoryRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  categoryChip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  categoryChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  categoryChipText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  categoryChipTextActive: { color: Colors.white },
});
