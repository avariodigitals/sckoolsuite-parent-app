/**
 * Reusable UI primitives — thin wrappers around React Native components
 * with the SckoolSuite theme applied.
 */

import { ActivityIndicator, Pressable, Text, View, type ViewStyle, type TextStyle, type TextProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Spacing, Radius, Typography, FontWeight, Shadows } from "@/constants/theme";
import type { ReactNode } from "react";

// ── Card ──────────────────────────────────────────────────────────────────

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
  padded?: boolean;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: Colors.surface,
          borderRadius: Radius.lg,
          ...Shadows.sm,
          borderWidth: 1,
          borderColor: Colors.border,
        },
        padded && { padding: Spacing.lg },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ── Button ────────────────────────────────────────────────────────────────

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
  style?: ViewStyle;
  fullWidth?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  size = "md",
  style,
  fullWidth,
  icon,
}: ButtonProps) {
  const variantStyles: Record<string, ViewStyle> = {
    primary: { backgroundColor: Colors.primary },
    secondary: { backgroundColor: Colors.accent },
    outline: {
      backgroundColor: Colors.transparent,
      borderWidth: 1.5,
      borderColor: Colors.primary,
    },
    danger: { backgroundColor: Colors.danger },
    ghost: { backgroundColor: Colors.transparent },
  };

  const labelStyles: Record<string, TextStyle> = {
    primary: { color: Colors.white },
    secondary: { color: Colors.white },
    outline: { color: Colors.primary },
    danger: { color: Colors.white },
    ghost: { color: Colors.primary },
  };

  const sizeStyles: Record<string, ViewStyle> = {
    sm: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md },
    md: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
    lg: { paddingVertical: Spacing.lg, paddingHorizontal: Spacing.xl },
  };

  const labelSize: Record<string, number> = {
    sm: Typography.sm,
    md: Typography.base,
    lg: Typography.lg,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          borderRadius: Radius.md,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: Spacing.sm,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && { width: "100%" },
        style,
      ]}
    >
      {loading && <ActivityIndicator size="small" color={labelStyles[variant].color} />}
      {!loading && icon && <Ionicons name={icon} size={labelSize[size] + 2} color={labelStyles[variant].color} />}
      <Text
        style={[
          { fontSize: labelSize[size], fontWeight: FontWeight.semibold },
          labelStyles[variant],
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// ── Text helpers ──────────────────────────────────────────────────────────

export function Heading({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return (
    <Text style={{ fontSize: Typography.heading, fontWeight: FontWeight.bold, color: Colors.text, ...style }}>
      {children}
    </Text>
  );
}

export function Title({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return (
    <Text style={{ fontSize: Typography.title, fontWeight: FontWeight.bold, color: Colors.text, ...style }}>
      {children}
    </Text>
  );
}

export function BodyText({ children, style, ...rest }: { children: ReactNode; style?: TextStyle } & TextProps) {
  return (
    <Text style={{ fontSize: Typography.body, color: Colors.text, ...style }} {...rest}>{children}</Text>
  );
}

export function Caption({ children, style, ...rest }: { children: ReactNode; style?: TextStyle } & TextProps) {
  return (
    <Text style={{ fontSize: Typography.caption, color: Colors.textSecondary, ...style }} {...rest}>
      {children}
    </Text>
  );
}

export function Muted({ children, style, ...rest }: { children: ReactNode; style?: TextStyle } & TextProps) {
  return (
    <Text style={{ fontSize: Typography.sm, color: Colors.textMuted, ...style }} {...rest}>{children}</Text>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────

export function Badge({
  label,
  color = "neutral",
}: {
  label: string;
  color?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  const colors: Record<string, { bg: string; text: string }> = {
    neutral: { bg: Colors.border, text: Colors.textSecondary },
    success: { bg: Colors.successLight, text: Colors.success },
    warning: { bg: Colors.warningLight, text: Colors.warning },
    danger: { bg: Colors.dangerLight, text: Colors.danger },
    info: { bg: Colors.infoLight, text: Colors.info },
  };
  const c = colors[color];
  return (
    <View style={{ backgroundColor: c.bg, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs }}>
      <Text style={{ fontSize: Typography.xs, fontWeight: FontWeight.semibold, color: c.text }}>
        {label}
      </Text>
    </View>
  );
}

// ── Loading / Empty states ────────────────────────────────────────────────

export function LoadingSpinner({ label }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl, gap: Spacing.md }}>
      <ActivityIndicator size="large" color={Colors.primary} />
      {label && <Text style={{ color: Colors.textSecondary, fontSize: Typography.sm }}>{label}</Text>}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon?: ReactNode;
  title: string;
  message: string;
}) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl, gap: Spacing.sm }}>
      {icon}
      <Text style={{ fontSize: Typography.lg, fontWeight: FontWeight.semibold, color: Colors.text, textAlign: "center" }}>
        {title}
      </Text>
      <Text style={{ fontSize: Typography.sm, color: Colors.textSecondary, textAlign: "center" }}>
        {message}
      </Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl, gap: Spacing.md }}>
      <Text style={{ fontSize: Typography.lg, fontWeight: FontWeight.semibold, color: Colors.danger, textAlign: "center" }}>
        Something went wrong
      </Text>
      <Text style={{ fontSize: Typography.sm, color: Colors.textSecondary, textAlign: "center" }}>
        {message}
      </Text>
      {onRetry && <Button label="Try Again" onPress={onRetry} variant="outline" size="sm" />}
    </View>
  );
}

// ── Section header ────────────────────────────────────────────────────────

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md }}>
      <Text style={{ fontSize: Typography.lg, fontWeight: FontWeight.bold, color: Colors.text }}>
        {title}
      </Text>
      {action}
    </View>
  );
}

// ── Divider ───────────────────────────────────────────────────────────────

export function Divider() {
  return <View style={{ height: 1, backgroundColor: Colors.border, marginVertical: Spacing.md }} />;
}
