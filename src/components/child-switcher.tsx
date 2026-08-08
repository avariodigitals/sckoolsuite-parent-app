/**
 * Child switcher — dropdown/picker for selecting which child to view.
 * Parents with multiple children use this to switch context.
 */

import { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useAuthStore } from "@/lib/auth-store";
import { useChildStore } from "@/lib/child-store";
import { Colors, Spacing, Radius, Typography, FontWeight } from "@/constants/theme";
import { getInitials } from "@/lib/utils";

export function ChildSwitcher() {
  const [open, setOpen] = useState(false);
  const profile = useAuthStore((s) => s.profile);
  const activeChild = useChildStore((s) => s.activeChild);
  const children = useChildStore((s) => s.children);
  const setChildren = useChildStore((s) => s.setChildren);
  const setActiveChild = useChildStore((s) => s.setActiveChild);
  const hydrate = useChildStore((s) => s.hydrate);

  // Sync children from profile into child store
  useEffect(() => {
    if (profile && profile.children.length > 0) {
      hydrate(profile.children);
    }
  }, [profile, hydrate]);

  if (!activeChild || children.length === 0) {
    return null;
  }

  if (children.length === 1) {
    return (
      <View style={styles.singleChild}>
        <View style={styles.initialsCircle}>
          <Text style={styles.initialsText}>{getInitials(activeChild.name)}</Text>
        </View>
        <View>
          <Text style={styles.childName} numberOfLines={1}>{activeChild.name}</Text>
          {activeChild.className && (
            <Text style={styles.childClass} numberOfLines={1}>{activeChild.className}</Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <>
      <Pressable style={styles.switcher} onPress={() => setOpen(true)}>
        <View style={styles.initialsCircle}>
          <Text style={styles.initialsText}>{getInitials(activeChild.name)}</Text>
        </View>
        <View style={styles.switcherInfo}>
          <Text style={styles.childName} numberOfLines={1}>{activeChild.name}</Text>
          {activeChild.className && (
            <Text style={styles.childClass} numberOfLines={1}>{activeChild.className}</Text>
          )}
        </View>
        <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOpen(false)}>
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Child</Text>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={24} color={Colors.textMuted} />
              </Pressable>
            </View>
            <FlatList
              data={children}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.childItem,
                    item.id === activeChild.id && styles.childItemActive,
                  ]}
                  onPress={async () => {
                    await setActiveChild(item);
                    setOpen(false);
                  }}
                >
                  <View style={styles.initialsCircle}>
                    <Text style={styles.initialsText}>{getInitials(item.name)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.childName}>{item.name}</Text>
                    {item.className && <Text style={styles.childClass}>{item.className}</Text>}
                  </View>
                  {item.id === activeChild.id && (
                    <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                  )}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  singleChild: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  switcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: 220,
  },
  switcherInfo: {
    flex: 1,
  },
  initialsCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  childName: {
    fontSize: Typography.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  childClass: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingBottom: 32,
    maxHeight: "70%",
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
  childItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  childItemActive: {
    backgroundColor: Colors.infoLight,
  },
});
