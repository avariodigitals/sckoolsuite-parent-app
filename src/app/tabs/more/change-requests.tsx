/**
 * Change requests screen — request profile/data changes.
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
import type { ChangeRequestsResponse, ChangeRequestCreateResponse } from "@/types/api";

const REQUEST_TYPES = [
  { value: "NAME_CHANGE", label: "Name Change" },
  { value: "CHILD_EDIT", label: "Child Information" },
  { value: "GUARDIAN_BIO", label: "Guardian Details" },
];

export default function ChangeRequestsScreen() {
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const requestsQuery = useQuery({
    queryKey: ["parent-change-requests"],
    queryFn: () => api.get<ChangeRequestsResponse>("/api/parent/change-requests"),
  });

  const submitMut = useMutation({
    mutationFn: (body: any) => api.post<ChangeRequestCreateResponse>("/api/parent/change-requests", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parent-change-requests"] });
      setShowModal(false);
    },
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to submit request."),
  });

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={requestsQuery.isFetching} onRefresh={() => requestsQuery.refetch()} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        <Button label="New Change Request" onPress={() => setShowModal(true)} fullWidth style={{ marginBottom: Spacing.lg }} />

        {requestsQuery.isLoading ? (
          <LoadingSpinner label="Loading requests..." />
        ) : requestsQuery.data?.requests?.length ? (
          <View style={styles.list}>
            {requestsQuery.data.requests.map((r: any) => (
              <Card key={r.id}>
                <View style={styles.reqHeader}>
                  <Badge label={r.type?.replace(/_/g, " ") ?? "REQUEST"} color="info" />
                  <Badge label={r.status ?? "PENDING"} color={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "warning"} />
                </View>
                {r.requestData && (
                  <View style={styles.reqData}>
                    {Object.entries(r.requestData).map(([key, val]: any) => (
                      <View key={key} style={styles.reqDataRow}>
                        <Muted style={{ flex: 1 }}>{key}:</Muted>
                        <Caption style={{ flex: 1, fontWeight: FontWeight.semibold }}>{String(val)}</Caption>
                      </View>
                    ))}
                  </View>
                )}
                {r.createdAt && <Muted style={{ marginTop: Spacing.sm }}>{formatDate(r.createdAt)}</Muted>}
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="create-outline" size={48} color={Colors.textMuted} />}
            title="No Change Requests"
            message="Requests to change your or your child's information will appear here."
          />
        )}
      </ScrollView>

      <ChangeRequestModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={(data: any) => submitMut.mutate(data)}
        loading={submitMut.isPending}
      />
    </SafeAreaView>
  );
}

function ChangeRequestModal({ visible, onClose, onSubmit, loading }: any) {
  const [type, setType] = useState("NAME_CHANGE");
  const [details, setDetails] = useState("{}");

  function handleSubmit() {
    let requestData: any;
    try {
      requestData = JSON.parse(details);
    } catch {
      Alert.alert("Invalid JSON", "Please enter valid JSON for the request data.");
      return;
    }
    onSubmit({ type, requestData });
    setDetails("{}");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Change Request</Text>
            <Pressable onPress={onClose}><Ionicons name="close" size={24} color={Colors.textMuted} /></Pressable>
          </View>
          <View style={styles.modalBody}>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Request Type</Text>
              <View style={styles.typeRow}>
                {REQUEST_TYPES.map((t) => (
                  <Pressable key={t.value} style={[styles.typeChip, type === t.value && styles.typeChipActive]} onPress={() => setType(t.value)}>
                    <Text style={[styles.typeChipText, type === t.value && styles.typeChipTextActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Request Data (JSON)</Text>
              <TextInput
                style={[styles.modalInput, styles.modalInputMultiline]}
                value={details}
                onChangeText={setDetails}
                placeholder='{"firstName": "New Name"}'
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={6}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Button label="Submit Request" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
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
  reqHeader: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.sm },
  reqData: { marginTop: Spacing.sm, gap: Spacing.xs },
  reqDataRow: { flexDirection: "row" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text },
  modalBody: { padding: Spacing.lg },
  modalField: { marginBottom: Spacing.lg },
  modalFieldLabel: { fontSize: Typography.sm, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: Spacing.xs },
  modalInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: Typography.base, color: Colors.text, backgroundColor: Colors.background, fontFamily: "monospace" },
  modalInputMultiline: { minHeight: 120, textAlignVertical: "top" },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  typeChip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  typeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeChipText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  typeChipTextActive: { color: Colors.white },
});
