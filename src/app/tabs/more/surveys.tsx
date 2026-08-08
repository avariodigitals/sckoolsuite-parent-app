/**
 * Surveys screen — view and respond to school surveys.
 */

import { useState } from "react";
import { View, StyleSheet, ScrollView, Text, TextInput, Pressable, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Card, Button, BodyText, Caption, Muted, Badge, LoadingSpinner, EmptyState, Divider } from "@/components/ui";
import { api } from "@/lib/api";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";

export default function SurveysScreen() {
  const [activeSurvey, setActiveSurvey] = useState<any | null>(null);
  const queryClient = useQueryClient();

  const surveysQuery = useQuery({
    queryKey: ["parent-surveys"],
    queryFn: () => api.get<any[]>("/api/surveys"),
  });

  const respondMut = useMutation({
    mutationFn: ({ id, responses }: { id: number; responses: any }) =>
      api.post(`/api/surveys/${id}/respond`, { responses }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parent-surveys"] });
      setActiveSurvey(null);
      Alert.alert("Thank You", "Your survey response has been submitted.");
    },
    onError: (err: any) => Alert.alert("Error", err.message || "Failed to submit survey."),
  });

  if (activeSurvey) {
    return (
      <SurveyDetail
        survey={activeSurvey}
        onBack={() => setActiveSurvey(null)}
        onSubmit={(responses: any) => respondMut.mutate({ id: activeSurvey.id, responses })}
        loading={respondMut.isPending}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={surveysQuery.isFetching} onRefresh={() => surveysQuery.refetch()} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        {surveysQuery.isLoading ? (
          <LoadingSpinner label="Loading surveys..." />
        ) : surveysQuery.data?.length ? (
          <View style={styles.list}>
            {surveysQuery.data.map((s: any) => (
              <Card key={s.id}>
                <View style={styles.surveyHeader}>
                  <Text style={styles.surveyTitle}>{s.title}</Text>
                  {s.hasResponded ? (
                    <Badge label="Completed" color="success" />
                  ) : (
                    <Badge label="Pending" color="warning" />
                  )}
                </View>
                {s.description && <Caption style={{ marginTop: Spacing.xs }}>{s.description}</Caption>}
                {!s.hasResponded && (
                  <Button label="Take Survey" size="sm" onPress={() => setActiveSurvey(s)} style={{ marginTop: Spacing.md }} />
                )}
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Ionicons name="bar-chart-outline" size={48} color={Colors.textMuted} />}
            title="No Surveys"
            message="Surveys from your school will appear here when available."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SurveyDetail({ survey, onBack, onSubmit, loading }: any) {
  const [responses, setResponses] = useState<Record<number, any>>({});

  function handleSubmit() {
    const required = survey.questions?.filter((q: any) => q.required) ?? [];
    for (const q of required) {
      if (!responses[q.id]) {
        Alert.alert("Required", `Please answer: ${q.text}`);
        return;
      }
    }
    onSubmit(responses);
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.detailHeader}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </Pressable>
        <Text style={styles.detailTitle}>{survey.title}</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {survey.description && <Caption style={{ marginBottom: Spacing.lg }}>{survey.description}</Caption>}
        {survey.questions?.map((q: any, i: number) => (
          <Card key={q.id} style={{ marginBottom: Spacing.md }}>
            <Text style={styles.questionText}>
              {i + 1}. {q.text}
              {q.required && <Text style={styles.required}> *</Text>}
            </Text>
            {q.type === "TEXT" && (
              <TextInput
                style={styles.textInput}
                placeholder="Your answer..."
                placeholderTextColor={Colors.textMuted}
                value={responses[q.id] ?? ""}
                onChangeText={(v) => setResponses({ ...responses, [q.id]: v })}
                multiline
              />
            )}
            {q.type === "RATING" && (
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable key={n} onPress={() => setResponses({ ...responses, [q.id]: n })}>
                    <Ionicons
                      name={n <= (responses[q.id] ?? 0) ? "star" : "star-outline"}
                      size={32}
                      color={n <= (responses[q.id] ?? 0) ? "#F59E0B" : Colors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            )}
            {q.type === "MULTIPLE_CHOICE" && (
              <View style={styles.choices}>
                {q.options?.map((opt: string) => (
                  <Pressable
                    key={opt}
                    style={[styles.choice, responses[q.id] === opt && styles.choiceActive]}
                    onPress={() => setResponses({ ...responses, [q.id]: opt })}
                  >
                    <Text style={[styles.choiceText, responses[q.id] === opt && styles.choiceTextActive]}>{opt}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Card>
        ))}
        <Button label="Submit Survey" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.lg },
  list: { gap: Spacing.md },
  surveyHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: Spacing.sm },
  surveyTitle: { fontSize: Typography.md, fontWeight: FontWeight.semibold, color: Colors.text, flex: 1 },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md, padding: Spacing.lg, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backBtn: { padding: Spacing.xs },
  detailTitle: { fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text, flex: 1 },
  questionText: { fontSize: Typography.base, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: Spacing.md },
  required: { color: Colors.danger },
  textInput: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: Typography.base, color: Colors.text, backgroundColor: Colors.background, minHeight: 80, textAlignVertical: "top" },
  ratingRow: { flexDirection: "row", gap: Spacing.md },
  choices: { gap: Spacing.xs },
  choice: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  choiceActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  choiceText: { fontSize: Typography.base, color: Colors.text },
  choiceTextActive: { color: Colors.white, fontWeight: FontWeight.semibold },
});
