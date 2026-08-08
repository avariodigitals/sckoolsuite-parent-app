/**
 * Profile screen — view and edit parent profile, upload child avatar.
 */

import { useState } from "react";
import { View, StyleSheet, ScrollView, Text, TextInput, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

import { Card, Button, BodyText, Caption, Muted, Badge, Divider } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { getInitials } from "@/lib/utils";
import type { ParentProfile } from "@/types/api";

export default function ProfileScreen() {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const children = useChildStore((s) => s.children);
  const activeChild = useChildStore((s) => s.activeChild);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    email: profile?.email ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    emergencyContact: profile?.emergencyContact ?? "",
    title: profile?.title ?? "",
    occupation: profile?.occupation ?? "",
    employerName: profile?.employerName ?? "",
    workAddress: profile?.workAddress ?? "",
    workPhone: profile?.workPhone ?? "",
  });

  const saveMut = useMutation({
    mutationFn: (body: any) => api.post<{ ok: true }>("/api/parent/profile", body),
    onSuccess: () => {
      setProfile({ ...profile!, ...form } as ParentProfile);
      setEditing(false);
      Alert.alert("Saved", "Your profile has been updated.");
    },
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to save profile."),
  });

  const avatarMut = useMutation({
    mutationFn: ({ studentId, formData }: { studentId: number; formData: FormData }) =>
      api.upload<{ url: string }>(`/api/parent/student-avatar`, formData),
    onSuccess: () => Alert.alert("Success", "Avatar updated."),
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to upload avatar."),
  });

  async function pickAvatar() {
    if (!activeChild) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const formData = new FormData();
    formData.append("studentId", String(activeChild.id));
    formData.append("file", {
      uri: result.assets[0].uri,
      type: "image/jpeg",
      name: "avatar.jpg",
    } as any);

    avatarMut.mutate({ studentId: activeChild.id, formData });
  }

  function handleSave() {
    saveMut.mutate(form);
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Profile header */}
        <Card style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(profile?.name ?? "P")}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{profile?.name ?? "Parent"}</Text>
              <Caption>{profile?.email}</Caption>
              {profile?.phone && <Caption>{profile.phone}</Caption>}
            </View>
            <Button
              label={editing ? "Cancel" : "Edit"}
              size="sm"
              variant={editing ? "ghost" : "outline"}
              onPress={() => setEditing(!editing)}
            />
          </View>
        </Card>

        {/* Editable fields */}
        {editing ? (
          <Card>
            <Text style={styles.sectionLabel}>Contact Information</Text>
            <FormField label="Email" value={form.email} onChangeText={(v: string) => setForm({ ...form, email: v })} />
            <FormField label="Phone" value={form.phone} onChangeText={(v: string) => setForm({ ...form, phone: v })} keyboardType="phone-pad" />
            <FormField label="Address" value={form.address} onChangeText={(v: string) => setForm({ ...form, address: v })} multiline />
            <FormField label="Emergency Contact" value={form.emergencyContact} onChangeText={(v: string) => setForm({ ...form, emergencyContact: v })} />
            <Divider />
            <Text style={styles.sectionLabel}>Employment</Text>
            <FormField label="Title" value={form.title} onChangeText={(v: string) => setForm({ ...form, title: v })} />
            <FormField label="Occupation" value={form.occupation} onChangeText={(v: string) => setForm({ ...form, occupation: v })} />
            <FormField label="Employer" value={form.employerName} onChangeText={(v: string) => setForm({ ...form, employerName: v })} />
            <FormField label="Work Address" value={form.workAddress} onChangeText={(v: string) => setForm({ ...form, workAddress: v })} multiline />
            <FormField label="Work Phone" value={form.workPhone} onChangeText={(v: string) => setForm({ ...form, workPhone: v })} keyboardType="phone-pad" />
            <Button label="Save Changes" onPress={handleSave} loading={saveMut.isPending} fullWidth size="lg" style={{ marginTop: Spacing.lg }} />
          </Card>
        ) : (
          <>
            {/* Read-only profile details */}
            <Card>
              <Text style={styles.sectionLabel}>Contact</Text>
              <DetailRow label="Email" value={profile?.email} />
              <DetailRow label="Phone" value={profile?.phone} />
              <DetailRow label="Address" value={profile?.address} />
              <DetailRow label="Emergency" value={profile?.emergencyContact} />
              <Divider />
              <Text style={styles.sectionLabel}>Employment</Text>
              <DetailRow label="Title" value={profile?.title} />
              <DetailRow label="Occupation" value={profile?.occupation} />
              <DetailRow label="Employer" value={profile?.employerName} />
              <DetailRow label="Work Phone" value={profile?.workPhone} />
            </Card>
          </>
        )}

        {/* Children */}
        <Text style={styles.sectionTitle}>Children</Text>
        {children.map((child) => (
          <Card key={child.id} style={{ marginBottom: Spacing.md }}>
            <View style={styles.childRow}>
              <View style={styles.childAvatar}>
                <Text style={styles.childAvatarText}>{getInitials(child.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.childName}>{child.name}</Text>
                {child.className && <Caption>{child.className}</Caption>}
                {child.dateOfBirth && <Muted>Born: {child.dateOfBirth.split("T")[0]}</Muted>}
              </View>
              {child.id === activeChild?.id && <Badge label="Active" color="info" />}
            </View>
            {child.id === activeChild?.id && (
              <Button label="Upload Avatar" variant="outline" size="sm" onPress={pickAvatar} loading={avatarMut.isPending} style={{ marginTop: Spacing.md }} />
            )}
          </Card>
        ))}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function FormField({ label, value, onChangeText, keyboardType, multiline }: any) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, multiline && styles.fieldInputMultiline]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholderTextColor={Colors.textMuted}
      />
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.detailRow}>
      <Muted style={{ width: 100 }}>{label}</Muted>
      <Text style={styles.detailValue}>{value || "\u2014"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.lg },
  profileCard: { marginBottom: Spacing.lg },
  profileHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 24, fontWeight: FontWeight.bold, color: Colors.white },
  profileName: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text },
  sectionLabel: { fontSize: Typography.sm, fontWeight: FontWeight.bold, color: Colors.textSecondary, marginBottom: Spacing.md, marginTop: Spacing.xs },
  sectionTitle: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  field: { marginBottom: Spacing.md },
  fieldLabel: { fontSize: Typography.xs, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: Spacing.xs },
  fieldInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: Typography.base, color: Colors.text, backgroundColor: Colors.background },
  fieldInputMultiline: { minHeight: 60, textAlignVertical: "top" },
  detailRow: { flexDirection: "row", paddingVertical: Spacing.xs },
  detailValue: { flex: 1, fontSize: Typography.sm, color: Colors.text },
  childRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  childAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primary + "20", alignItems: "center", justifyContent: "center" },
  childAvatarText: { fontSize: 18, fontWeight: FontWeight.bold, color: Colors.primary },
  childName: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text },
});
