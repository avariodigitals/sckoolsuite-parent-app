/**
 * Finance screen — bills, invoices, optionals, payment notification, bookshop.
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
  SectionHeader,
  Divider,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { formatMoney, formatDate } from "@/lib/utils";
import type {
  BillContestListResponse,
  BillOptionalsResponse,
  OptionalOptInResponse,
  BookshopResponse,
  PaymentNotifyResponse,
} from "@/types/api";

export default function FinanceScreen() {
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const queryClient = useQueryClient();
  const activeChild = useChildStore((s) => s.activeChild);

  const contestsQuery = useQuery({
    queryKey: ["bill-contests"],
    queryFn: () => api.get<BillContestListResponse>("/api/parent/bills/contest"),
  });

  const optionalsQuery = useQuery({
    queryKey: ["bill-optionals"],
    queryFn: () => api.get<BillOptionalsResponse>("/api/parent/bills/optionals"),
  });

  const bookshopQuery = useQuery({
    queryKey: ["parent-bookshop"],
    queryFn: () => api.get<BookshopResponse>("/api/parent/bookshop"),
  });

  const optInMut = useMutation({
    mutationFn: (body: any) =>
      api.post<OptionalOptInResponse>("/api/parent/bills/optionals", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bill-optionals"] });
      Alert.alert("Success", "Your optional fee request has been submitted for approval.");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.message || "Failed to opt in. Please try again.");
    },
  });

  const paymentMut = useMutation({
    mutationFn: (body: any) =>
      api.post<PaymentNotifyResponse>("/api/parent/payments/notify", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bill-contests"] });
      setShowPaymentModal(false);
      Alert.alert("Success", "Payment notification sent to the school.");
    },
    onError: (err: any) => {
      Alert.alert("Error", err.message || "Failed to send payment notification.");
    },
  });

  const bookshopItems = bookshopQuery.data?.assignments ?? [];
  const totalUnpaid = bookshopItems.filter((a) => !a.isPaid).reduce((s, a) => s + a.total, 0);
  const totalPaid = bookshopItems.filter((a) => a.isPaid).reduce((s, a) => s + a.total, 0);

  const refreshing =
    contestsQuery.isFetching || optionalsQuery.isFetching || bookshopQuery.isFetching;

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScreenHeader title="Finance" />
      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              contestsQuery.refetch();
              optionalsQuery.refetch();
              bookshopQuery.refetch();
            }}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard}>
            <Muted>Bookshop Paid</Muted>
            <Text style={[styles.summaryAmount, { color: Colors.success }]}>
              {formatMoney(totalPaid)}
            </Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Muted>Bookshop Unpaid</Muted>
            <Text style={[styles.summaryAmount, { color: Colors.warning }]}>
              {formatMoney(totalUnpaid)}
            </Text>
          </Card>
        </View>

        {/* Payment notify button */}
        <View style={styles.section}>
          <Button
            label="Notify School of Payment"
            onPress={() => setShowPaymentModal(true)}
            variant="outline"
            fullWidth
            icon="cash-outline"
          />
        </View>

        {/* Bill Contests */}
        <SectionHeader title="Bill Contests" />
        {contestsQuery.isLoading ? (
          <LoadingSpinner label="Loading contests..." />
        ) : contestsQuery.data?.contests?.length ? (
          <View style={styles.list}>
            {contestsQuery.data.contests.map((c: any, i: number) => (
              <Card key={c.id ?? i}>
                <View style={styles.contestRow}>
                  <View style={{ flex: 1 }}>
                    <BodyText style={{ fontWeight: FontWeight.semibold }}>
                      {c.billDescription ?? c.billId ? `Bill #${c.billId}` : "Contest"}
                    </BodyText>
                    {c.parentComment && <Caption style={{ marginTop: 2 }}>{c.parentComment}</Caption>}
                    {c.createdAt && <Muted style={{ marginTop: 2 }}>{formatDate(c.createdAt)}</Muted>}
                  </View>
                  <Badge
                    label={c.status ?? "PENDING"}
                    color={c.status === "APPROVED" ? "success" : c.status === "REJECTED" ? "danger" : "warning"}
                  />
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="document-outline" size={48} color={Colors.textMuted} />}
            title="No Contests"
            message="Bill contests you submit will appear here."
          />
        )}

        {/* Optional Fees */}
        <SectionHeader title="Optional Fees" />
        {optionalsQuery.isLoading ? (
          <LoadingSpinner label="Loading optionals..." />
        ) : optionalsQuery.data?.optionals?.length ? (
          <View style={styles.list}>
            {optionalsQuery.data.optionals.map((opt) => (
              <Card key={opt.id}>
                <View style={styles.optionalRow}>
                  <View style={{ flex: 1 }}>
                    <BodyText style={{ fontWeight: FontWeight.semibold }}>{opt.name}</BodyText>
                    <Caption style={{ marginTop: 2 }}>{opt.category}</Caption>
                    {opt.groupName && <Muted style={{ marginTop: 1 }}>{opt.groupName}</Muted>}
                    {opt.concessionName && (
                      <Badge label={opt.concessionName} color="info" />
                    )}
                  </View>
                  <View style={styles.optionalRight}>
                    <Text style={styles.optionalAmount}>{formatMoney(opt.amount)}</Text>
                    {opt.amount !== opt.baseAmount && (
                      <Text style={styles.optionalBaseAmount}>{formatMoney(opt.baseAmount)}</Text>
                    )}
                    <Button
                      label="Opt In"
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        if (opt.invoiceItemId) {
                          optInMut.mutate({
                            billId: opt.invoiceItemId,
                            feeItemIds: [opt.id],
                            parentComment: "",
                          });
                        }
                      }}
                      loading={optInMut.isPending}
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="pricetag-outline" size={48} color={Colors.textMuted} />}
            title="No Optional Fees"
            message="Optional fee items from your school will appear here."
          />
        )}

        {/* Bookshop */}
        <SectionHeader title="Bookshop Items" />
        {bookshopQuery.isLoading ? (
          <LoadingSpinner label="Loading bookshop..." />
        ) : bookshopItems.length ? (
          <View style={styles.list}>
            {bookshopItems.map((a) => (
              <Card key={a.id}>
                <View style={styles.bookshopRow}>
                  <View style={{ flex: 1 }}>
                    <BodyText style={{ fontWeight: FontWeight.semibold }}>{a.itemName}</BodyText>
                    <Caption style={{ marginTop: 2 }}>{a.categoryName} - {a.studentName}</Caption>
                    <Muted style={{ marginTop: 1 }}>{a.sessionName}</Muted>
                  </View>
                  <View style={styles.bookshopRight}>
                    <Text style={styles.bookshopAmount}>{formatMoney(a.total)}</Text>
                    <Badge label={a.isPaid ? "Paid" : "Unpaid"} color={a.isPaid ? "success" : "warning"} />
                    {a.status !== "ASSIGNED" && (
                      <Caption style={{ marginTop: 2 }}>{a.status}</Caption>
                    )}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="book-outline" size={48} color={Colors.textMuted} />}
            title="No Bookshop Items"
            message="Bookshop items assigned to your children will appear here."
          />
        )}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>

      {/* Payment notification modal */}
      <PaymentModal
        visible={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSubmit={(data) => paymentMut.mutate(data)}
        loading={paymentMut.isPending}
      />
    </SafeAreaView>
  );
}

// ── Payment modal ──────────────────────────────────────────────────────────

function PaymentModal({
  visible,
  onClose,
  onSubmit,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading?: boolean;
}) {
  const [invoiceId, setInvoiceId] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [bankName, setBankName] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);

  function handleSubmit() {
    if (!invoiceId.trim() || !amountPaid.trim()) {
      Alert.alert("Missing Info", "Please enter the invoice ID and amount paid.");
      return;
    }
    onSubmit({
      invoiceId: Number(invoiceId),
      amountPaid: Number(amountPaid),
      paymentMethod,
      bankName: bankName || undefined,
      transactionReference: transactionReference || undefined,
      paymentDate,
    });
    setInvoiceId("");
    setAmountPaid("");
    setBankName("");
    setTransactionReference("");
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Notify Payment</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView style={styles.modalBody}>
            <ModalField label="Invoice ID *">
              <TextInput style={styles.modalInput} value={invoiceId} onChangeText={setInvoiceId} placeholder="e.g. 123" placeholderTextColor={Colors.textMuted} keyboardType="numeric" />
            </ModalField>
            <ModalField label="Amount Paid *">
              <TextInput style={styles.modalInput} value={amountPaid} onChangeText={setAmountPaid} placeholder="e.g. 50000" placeholderTextColor={Colors.textMuted} keyboardType="numeric" />
            </ModalField>
            <ModalField label="Payment Method">
              <TextInput style={styles.modalInput} value={paymentMethod} onChangeText={setPaymentMethod} placeholder="BANK_TRANSFER" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Bank Name">
              <TextInput style={styles.modalInput} value={bankName} onChangeText={setBankName} placeholder="e.g. GTBank" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Transaction Reference">
              <TextInput style={styles.modalInput} value={transactionReference} onChangeText={setTransactionReference} placeholder="e.g. TXN123456" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <ModalField label="Payment Date">
              <TextInput style={styles.modalInput} value={paymentDate} onChangeText={setPaymentDate} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textMuted} />
            </ModalField>
            <Button label="Send Notification" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.lg, marginBottom: 32 }} />
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  summaryCard: { flex: 1 },
  summaryAmount: {
    fontSize: Typography.xl,
    fontWeight: FontWeight.bold,
    marginTop: Spacing.xs,
  },
  section: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  list: { padding: Spacing.lg, gap: Spacing.md },
  contestRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  optionalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  optionalRight: {
    alignItems: "flex-end",
    gap: Spacing.xs,
  },
  optionalAmount: {
    fontSize: Typography.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  optionalBaseAmount: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    textDecorationLine: "line-through",
  },
  bookshopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  bookshopRight: {
    alignItems: "flex-end",
    gap: Spacing.xs,
  },
  bookshopAmount: {
    fontSize: Typography.md,
    fontWeight: FontWeight.bold,
    color: Colors.text,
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
  modalBody: { padding: Spacing.lg },
  modalField: { marginBottom: Spacing.lg },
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
});
