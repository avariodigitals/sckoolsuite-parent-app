/**
 * Documents screen — view and download issued documents.
 */

import { View, StyleSheet, ScrollView, Text, Pressable, RefreshControl, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Card, BodyText, Caption, Muted, Badge, LoadingSpinner, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { formatDate } from "@/lib/utils";
import type { IssuedDocsResponse } from "@/types/api";

export default function DocumentsScreen() {
  const activeChild = useChildStore((s) => s.activeChild);

  const docsQuery = useQuery({
    queryKey: ["parent-docs", activeChild?.id],
    queryFn: () =>
      api.get<IssuedDocsResponse>(
        `/api/parent/issued-docs${activeChild ? `?childId=${activeChild.id}` : ""}`,
      ),
  });

  async function openDoc(url: string | null) {
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch {
      // ignore
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={docsQuery.isFetching} onRefresh={() => docsQuery.refetch()} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        {docsQuery.isLoading ? (
          <LoadingSpinner label="Loading documents..." />
        ) : docsQuery.data?.documents?.length ? (
          <View style={styles.list}>
            {docsQuery.data.documents.map((doc) => (
              <Card key={doc.id}>
                <View style={styles.docRow}>
                  <View style={styles.docIcon}>
                    <Ionicons name="document-text-outline" size={24} color={Colors.info} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docTitle}>{doc.title}</Text>
                    <Caption style={{ marginTop: 2 }}>{doc.typeLabel ?? doc.documentType}</Caption>
                    <Muted style={{ marginTop: 1 }}>{doc.studentName} - {formatDate(doc.createdAt)}</Muted>
                  </View>
                  <View style={styles.docRight}>
                    <Badge label={doc.status} color={doc.status === "ISSUED" ? "success" : "warning"} />
                    {doc.parentDownloadable && doc.fileUrl && (
                      <Pressable style={styles.downloadBtn} onPress={() => openDoc(doc.fileUrl)}>
                        <Ionicons name="download-outline" size={20} color={Colors.primary} />
                      </Pressable>
                    )}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />}
            title="No Documents"
            message="Documents issued by the school (certificates, letters) will appear here."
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
  docRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  docIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.infoLight, alignItems: "center", justifyContent: "center" },
  docTitle: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text },
  docRight: { alignItems: "flex-end", gap: Spacing.xs },
  downloadBtn: { padding: Spacing.xs },
});
