/**
 * Messages screen — two-way messaging with the school.
 */

import { useState } from "react";
import {
  View, StyleSheet, ScrollView, Text, TextInput, Modal, Pressable, Alert, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Card, Button, BodyText, Caption, Muted, Badge, LoadingSpinner, EmptyState, Divider } from "@/components/ui";
import { api } from "@/lib/api";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { timeAgo } from "@/lib/utils";
import type { Message, MessageCreateResponse } from "@/types/api";

export default function MessagesScreen() {
  const [showCompose, setShowCompose] = useState(false);
  const queryClient = useQueryClient();

  const messagesQuery = useQuery({
    queryKey: ["parent-messages"],
    queryFn: () => api.get<Message[]>("/api/parent/messages"),
  });

  const sendMut = useMutation({
    mutationFn: (body: any) => api.post<MessageCreateResponse>("/api/parent/messages", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parent-messages"] });
      setShowCompose(false);
    },
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to send message."),
  });

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={messagesQuery.isFetching} onRefresh={() => messagesQuery.refetch()} colors={[Colors.primary]} />
        }
        contentContainerStyle={styles.content}
      >
        <Button label="Compose Message" onPress={() => setShowCompose(true)} fullWidth icon="create" style={{ marginBottom: Spacing.lg }} />

        {messagesQuery.isLoading ? (
          <LoadingSpinner label="Loading messages..." />
        ) : messagesQuery.data?.length ? (
          <View style={styles.list}>
            {messagesQuery.data.map((msg) => (
              <Card key={msg.id}>
                <View style={styles.msgHeader}>
                  <Text style={styles.msgSubject} numberOfLines={1}>{msg.subject}</Text>
                  <Badge label={msg.status} color={msg.status === "READ" ? "success" : "info"} />
                </View>
                <Caption style={{ marginTop: Spacing.xs }} numberOfLines={3}>{msg.message}</Caption>
                <View style={styles.msgFooter}>
                  <Ionicons name="person-outline" size={14} color={Colors.textMuted} />
                  <Muted>To: {msg.recipient}</Muted>
                  <Muted style={{ marginLeft: "auto" }}>{timeAgo(msg.createdAt)}</Muted>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="chatbubbles-outline" size={48} color={Colors.textMuted} />}
            title="No Messages"
            message="Messages sent to or received from your school will appear here."
          />
        )}
      </ScrollView>

      <ComposeModal
        visible={showCompose}
        onClose={() => setShowCompose(false)}
        onSubmit={(data: any) => sendMut.mutate(data)}
        loading={sendMut.isPending}
      />
    </SafeAreaView>
  );
}

function ComposeModal({ visible, onClose, onSubmit, loading }: any) {
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit() {
    if (!recipient.trim() || !subject.trim() || !message.trim()) {
      Alert.alert("Missing Info", "Please fill in all fields.");
      return;
    }
    onSubmit({ recipient: recipient.trim(), subject: subject.trim(), message: message.trim() });
    setRecipient(""); setSubject(""); setMessage("");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Message</Text>
            <Pressable onPress={onClose}><Ionicons name="close" size={24} color={Colors.textMuted} /></Pressable>
          </View>
          <View style={styles.modalBody}>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Recipient</Text>
              <TextInput style={styles.modalInput} value={recipient} onChangeText={setRecipient} placeholder="e.g. Class Teacher" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Subject</Text>
              <TextInput style={styles.modalInput} value={subject} onChangeText={setSubject} placeholder="Message subject" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Message</Text>
              <TextInput style={[styles.modalInput, styles.modalInputMultiline]} value={message} onChangeText={setMessage} placeholder="Type your message..." placeholderTextColor={Colors.textMuted} multiline numberOfLines={5} />
            </View>
            <Button label="Send Message" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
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
  msgHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.sm },
  msgSubject: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text, flex: 1 },
  msgFooter: { flexDirection: "row", alignItems: "center", gap: Spacing.xs, marginTop: Spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text },
  modalBody: { padding: Spacing.lg },
  modalField: { marginBottom: Spacing.lg },
  modalFieldLabel: { fontSize: Typography.sm, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: Spacing.xs },
  modalInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: Typography.base, color: Colors.text, backgroundColor: Colors.background },
  modalInputMultiline: { minHeight: 120, textAlignVertical: "top" },
});
