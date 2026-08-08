/**
 * SafePickup screen — one-time tokens, saved pickup persons, and guardians.
 */

import { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  TextInput,
  Modal,
  Pressable,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight, Shadows } from "@/constants/theme";
import { formatDateTime, timeAgo } from "@/lib/utils";
import type {
  PickupTokensResponse,
  PickupTokenCreateResponse,
  PickupPersonsResponse,
  PickupPersonCreateResponse,
  GuardiansResponse,
} from "@/types/api";

type Tab = "tokens" | "persons" | "guardians";

export default function SafePickupScreen() {
  const [tab, setTab] = useState<Tab>("tokens");
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [showPersonModal, setShowPersonModal] = useState(false);
  const queryClient = useQueryClient();

  const activeChild = useChildStore((s) => s.activeChild);

  // ── Queries ────────────────────────────────────────────────────────────

  const tokensQuery = useQuery({
    queryKey: ["pickup-tokens"],
    queryFn: () => api.get<PickupTokensResponse>("/api/parent/pickup-token"),
    enabled: !!activeChild,
  });

  const personsQuery = useQuery({
    queryKey: ["pickup-persons"],
    queryFn: () => api.get<PickupPersonsResponse>("/api/parent/pickup-persons"),
    enabled: !!activeChild,
  });

  const guardiansQuery = useQuery({
    queryKey: ["guardians", activeChild?.id],
    queryFn: () =>
      api.get<GuardiansResponse>(
        `/api/parent/guardians${activeChild ? `?studentId=${activeChild.id}` : ""}`,
      ),
    enabled: !!activeChild,
  });

  // ── Mutations ──────────────────────────────────────────────────────────

  const createTokenMut = useMutation({
    mutationFn: (body: any) => api.post<PickupTokenCreateResponse>("/api/parent/pickup-token", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pickup-tokens"] });
      setShowTokenModal(false);
    },
  });

  const createPersonMut = useMutation({
    mutationFn: (body: any) =>
      api.post<PickupPersonCreateResponse>("/api/parent/pickup-persons", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pickup-persons"] });
      setShowPersonModal(false);
    },
  });

  const updatePersonMut = useMutation({
    mutationFn: ({ id, body }: { id: number; body: any }) =>
      api.patch(`/api/parent/pickup-persons/${id}`, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["pickup-persons"] }),
  });

  const deletePersonMut = useMutation({
    mutationFn: (id: number) => api.delete(`/api/parent/pickup-persons/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["pickup-persons"] }),
  });

  // ── Handlers ───────────────────────────────────────────────────────────

  function handleExpirePerson(id: number) {
    Alert.alert("Expire Pickup Person?", "This token will no longer work for pickups.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Expire",
        style: "destructive",
        onPress: () => updatePersonMut.mutate({ id, body: { status: "EXPIRED" } }),
      },
    ]);
  }

  function handleDeletePerson(id: number) {
    Alert.alert("Delete Pickup Person?", "This will permanently remove the pickup person.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deletePersonMut.mutate(id),
      },
    ]);
  }

  const refreshing = tokensQuery.isFetching || personsQuery.isFetching;

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScreenHeader title="SafePickup" />
      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              tokensQuery.refetch();
              personsQuery.refetch();
              guardiansQuery.refetch();
            }}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Tab selector */}
        <View style={styles.tabBar}>
          <TabButton label="Tokens" active={tab === "tokens"} onPress={() => setTab("tokens")} />
          <TabButton label="Persons" active={tab === "persons"} onPress={() => setTab("persons")} />
          <TabButton label="Guardians" active={tab === "guardians"} onPress={() => setTab("guardians")} />
        </View>

        {/* Tokens tab */}
        {tab === "tokens" && (
          <View style={styles.tabContent}>
            <Button
              label="Generate One-Time Token"
              onPress={() => setShowTokenModal(true)}
              fullWidth
              icon="add-circle"
            />
            {tokensQuery.isLoading ? (
              <LoadingSpinner label="Loading tokens..." />
            ) : tokensQuery.data?.tokens?.length ? (
              <View style={styles.list}>
                {tokensQuery.data.tokens.map((t) => (
                  <TokenCard key={t.id} token={t} />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Ionicons name="shield-outline" size={48} color={Colors.textMuted} />}
                title="No Tokens Yet"
                message="Generate a one-time token for someone to pick up your child."
              />
            )}
          </View>
        )}

        {/* Persons tab */}
        {tab === "persons" && (
          <View style={styles.tabContent}>
            <Button
              label="Add Pickup Person"
              onPress={() => setShowPersonModal(true)}
              fullWidth
            />
            {personsQuery.isLoading ? (
              <LoadingSpinner label="Loading pickup persons..." />
            ) : personsQuery.data?.persons?.length ? (
              <View style={styles.list}>
                {personsQuery.data.persons.map((p) => (
                  <PersonCard
                    key={p.id}
                    person={p}
                    onExpire={() => handleExpirePerson(p.id)}
                    onDelete={() => handleDeletePerson(p.id)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Ionicons name="people-outline" size={48} color={Colors.textMuted} />}
                title="No Saved Persons"
                message="Add a regular pickup person (e.g. a bikeman) with a reusable token."
              />
            )}
          </View>
        )}

        {/* Guardians tab */}
        {tab === "guardians" && (
          <View style={styles.tabContent}>
            {guardiansQuery.isLoading ? (
              <LoadingSpinner label="Loading guardians..." />
            ) : guardiansQuery.data?.guardians?.length ? (
              <View style={styles.list}>
                {guardiansQuery.data.guardians.map((g) => (
                  <Card key={g.id} style={styles.guardianCard}>
                    <View style={styles.guardianRow}>
                      <View style={styles.guardianInfo}>
                        <BodyText style={{ fontWeight: FontWeight.semibold }}>{g.relationship}</BodyText>
                        <Caption>{g.studentName}</Caption>
                      </View>
                      <View style={styles.guardianBadges}>
                        {g.isPrimary && <Badge label="Primary" color="info" />}
                        {g.isRestricted && <Badge label="Restricted" color="danger" />}
                      </View>
                    </View>
                    {g.restrictedNote && (
                      <Muted style={{ marginTop: Spacing.sm }}>{g.restrictedNote}</Muted>
                    )}
                  </Card>
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Ionicons name="people-circle-outline" size={48} color={Colors.textMuted} />}
                title="No Guardians"
                message="Guardians registered for your child will appear here."
              />
            )}
          </View>
        )}
      </ScrollView>

      {/* Generate token modal */}
      <TokenModal
        visible={showTokenModal}
        onClose={() => setShowTokenModal(false)}
        onSubmit={(data) => createTokenMut.mutate(data)}
        loading={createTokenMut.isPending}
        error={createTokenMut.error?.message}
        studentId={activeChild?.id}
      />

      {/* Add person modal */}
      <PersonModal
        visible={showPersonModal}
        onClose={() => setShowPersonModal(false)}
        onSubmit={(data) => createPersonMut.mutate(data)}
        loading={createPersonMut.isPending}
        error={createPersonMut.error?.message}
        studentId={activeChild?.id}
      />
    </SafeAreaView>
  );
}

// ── Token card ─────────────────────────────────────────────────────────────

function TokenCard({ token }: { token: any }) {
  const isActive = token.status === "ACTIVE" || token.status === "PENDING";
  const isVerified = token.status === "VERIFIED";
  const isExpired = token.status === "EXPIRED";

  return (
    <Card style={[styles.tokenCard, !isActive ? styles.tokenCardInactive : {}]}>
      <View style={styles.tokenHeader}>
        <Text style={styles.tokenCode}>{token.token}</Text>
        <Badge
          label={isVerified ? "VERIFIED" : isExpired ? "EXPIRED" : "ACTIVE"}
          color={isVerified ? "success" : isExpired ? "neutral" : "info"}
        />
      </View>
      <Caption style={{ marginTop: Spacing.sm }}>{token.studentName}</Caption>
      {token.className && <Muted>{token.className}</Muted>}
      <Divider />
      <View style={styles.tokenDetails}>
        {token.pickupPersonName && (
          <DetailRow icon="person-outline" label="Pickup by" value={token.pickupPersonName} />
        )}
        {token.pickupPersonPhone && (
          <DetailRow icon="call-outline" label="Phone" value={token.pickupPersonPhone} />
        )}
        <DetailRow icon="time-outline" label="Expires" value={formatDateTime(token.expiresAt)} />
        {token.verifiedAt && (
          <DetailRow icon="checkmark-circle-outline" label="Verified" value={formatDateTime(token.verifiedAt)} />
        )}
        {token.earlyPickup && (
          <View style={styles.earlyFlag}>
            <Ionicons name="warning-outline" size={14} color={Colors.warning} />
            <Text style={styles.earlyText}>Early Pickup</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

// ── Person card ────────────────────────────────────────────────────────────

function PersonCard({
  person,
  onExpire,
  onDelete,
}: {
  person: any;
  onExpire: () => void;
  onDelete: () => void;
}) {
  const isActive = person.status === "ACTIVE";
  return (
    <Card style={styles.personCard}>
      <View style={styles.personHeader}>
        <View style={styles.personInfo}>
          <BodyText style={{ fontWeight: FontWeight.semibold, fontSize: Typography.md }}>
            {person.name}
          </BodyText>
          {person.phone && <Caption>{person.phone}</Caption>}
          {person.relationship && <Muted>{person.relationship}</Muted>}
        </View>
        <Badge label={person.status} color={isActive ? "success" : "neutral"} />
      </View>

      <View style={styles.personTokenBox}>
        <Text style={styles.personTokenLabel}>Reusable Token</Text>
        <Text style={styles.personTokenCode}>{person.token}</Text>
      </View>

      <View style={styles.personStats}>
        <View style={styles.statItem}>
          <Ionicons name="checkmark-done-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.statText}>{person.pickupCount} pickups</Text>
        </View>
        {person.lastUsedAt && (
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.statText}>Last used {timeAgo(person.lastUsedAt)}</Text>
          </View>
        )}
      </View>

      {person.notes && <Muted style={{ marginTop: Spacing.sm }}>{person.notes}</Muted>}

      {isActive && (
        <View style={styles.personActions}>
          <Pressable style={styles.personActionBtn} onPress={onExpire}>
            <Ionicons name="pause-circle-outline" size={18} color={Colors.warning} />
            <Text style={[styles.personActionText, { color: Colors.warning }]}>Expire</Text>
          </Pressable>
          <Pressable style={styles.personActionBtn} onPress={onDelete}>
            <Ionicons name="trash-outline" size={18} color={Colors.danger} />
            <Text style={[styles.personActionText, { color: Colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

// ── Detail row ─────────────────────────────────────────────────────────────

function DetailRow({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={Colors.textMuted} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

// ── Tab button ─────────────────────────────────────────────────────────────

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.tabBtn, active && styles.tabBtnActive]}
      onPress={onPress}
    >
      <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{label}</Text>
    </Pressable>
  );
}

// ── Token modal ────────────────────────────────────────────────────────────

function TokenModal({
  visible,
  onClose,
  onSubmit,
  loading,
  error,
  studentId,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading?: boolean;
  error?: string;
  studentId?: number;
}) {
  const [pickupPersonName, setPickupPersonName] = useState("");
  const [pickupPersonPhone, setPickupPersonPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [validForMinutes, setValidForMinutes] = useState("30");

  function handleSubmit() {
    onSubmit({
      studentId,
      pickupPersonName: pickupPersonName || undefined,
      pickupPersonPhone: pickupPersonPhone || undefined,
      notes: notes || undefined,
      validForMinutes: Number(validForMinutes) || 30,
    });
    setPickupPersonName("");
    setPickupPersonPhone("");
    setNotes("");
    setValidForMinutes("30");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <ModalHeader title="Generate Token" onClose={onClose} />
          <ScrollView style={styles.modalBody}>
            <ModalField label="Pickup Person Name (optional)">
              <TextInput style={styles.modalInput} value={pickupPersonName} onChangeText={setPickupPersonName} placeholder="e.g. Uncle John" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Phone (optional)">
              <TextInput style={styles.modalInput} value={pickupPersonPhone} onChangeText={setPickupPersonPhone} placeholder="e.g. 08012345678" placeholderTextColor={Colors.textMuted} keyboardType="phone-pad" />
            </ModalField>
            <ModalField label="Valid for (minutes)">
              <TextInput style={styles.modalInput} value={validForMinutes} onChangeText={setValidForMinutes} placeholder="30" placeholderTextColor={Colors.textMuted} keyboardType="numeric" />
            </ModalField>
            <ModalField label="Notes (optional)">
              <TextInput style={[styles.modalInput, styles.modalInputMultiline]} value={notes} onChangeText={setNotes} placeholder="Any special instructions..." placeholderTextColor={Colors.textMuted} multiline numberOfLines={3} />
            </ModalField>
            {error && <Text style={styles.modalError}>{error}</Text>}
            <Button label="Generate Token" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ── Person modal ───────────────────────────────────────────────────────────

function PersonModal({
  visible,
  onClose,
  onSubmit,
  loading,
  error,
  studentId,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading?: boolean;
  error?: string;
  studentId?: number;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [notes, setNotes] = useState("");

  function handleSubmit() {
    if (!name.trim()) {
      Alert.alert("Name Required", "Please enter the pickup person's name.");
      return;
    }
    onSubmit({
      studentId,
      name: name.trim(),
      phone: phone || undefined,
      relationship: relationship || undefined,
      notes: notes || undefined,
    });
    setName("");
    setPhone("");
    setRelationship("");
    setNotes("");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <ModalHeader title="Add Pickup Person" onClose={onClose} />
          <ScrollView style={styles.modalBody}>
            <ModalField label="Name *">
              <TextInput style={styles.modalInput} value={name} onChangeText={setName} placeholder="e.g. Mr. Bola (Bikeman)" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Phone (optional)">
              <TextInput style={styles.modalInput} value={phone} onChangeText={setPhone} placeholder="e.g. 08012345678" placeholderTextColor={Colors.textMuted} keyboardType="phone-pad" />
            </ModalField>
            <ModalField label="Relationship (optional)">
              <TextInput style={styles.modalInput} value={relationship} onChangeText={setRelationship} placeholder="e.g. Uncle, Driver" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Notes (optional)">
              <TextInput style={[styles.modalInput, styles.modalInputMultiline]} value={notes} onChangeText={setNotes} placeholder="Any special instructions..." placeholderTextColor={Colors.textMuted} multiline numberOfLines={3} />
            </ModalField>
            {error && <Text style={styles.modalError}>{error}</Text>}
            <Button label="Add Pickup Person" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ── Modal helpers ──────────────────────────────────────────────────────────

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={styles.modalHeader}>
      <Text style={styles.modalTitle}>{title}</Text>
      <Pressable onPress={onClose}>
        <Ionicons name="close" size={24} color={Colors.textMuted} />
      </Pressable>
    </View>
  );
}

function ModalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.modalField}>
      <Text style={styles.modalFieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabBtnText: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  tabBtnTextActive: {
    color: Colors.white,
  },
  tabContent: { padding: Spacing.lg, gap: Spacing.md },
  list: { gap: Spacing.md },
  tokenCard: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.info,
  },
  tokenCardInactive: {
    opacity: 0.6,
    borderLeftColor: Colors.border,
  },
  tokenHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tokenCode: {
    fontSize: 32,
    fontWeight: FontWeight.extrabold,
    color: Colors.primary,
    letterSpacing: 6,
    fontVariant: ["tabular-nums"],
  },
  tokenDetails: { gap: Spacing.xs },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailLabel: {
    fontSize: Typography.sm,
    color: Colors.textMuted,
    width: 70,
  },
  detailValue: {
    fontSize: Typography.sm,
    color: Colors.text,
    flex: 1,
  },
  earlyFlag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    backgroundColor: Colors.warningLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
    alignSelf: "flex-start",
  },
  earlyText: {
    fontSize: Typography.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.warning,
  },
  personCard: {},
  personHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  personInfo: { flex: 1 },
  personTokenBox: {
    backgroundColor: Colors.primary + "08",
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    alignItems: "center",
  },
  personTokenLabel: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    fontWeight: FontWeight.medium,
  },
  personTokenCode: {
    fontSize: 28,
    fontWeight: FontWeight.extrabold,
    color: Colors.primary,
    letterSpacing: 4,
    marginTop: Spacing.xs,
  },
  personStats: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginTop: Spacing.md,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  statText: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
  },
  personActions: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  personActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  personActionText: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
  },
  guardianCard: {},
  guardianRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  guardianInfo: { flex: 1 },
  guardianBadges: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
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
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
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
  modalField: {
    marginBottom: Spacing.lg,
  },
  modalFieldLabel: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: Colors.text,
    backgroundColor: Colors.background,
  },
  modalInputMultiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  modalError: {
    color: Colors.danger,
    fontSize: Typography.sm,
    marginTop: Spacing.sm,
  },
});
