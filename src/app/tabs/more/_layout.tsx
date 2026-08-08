/**
 * More layout — stack navigator for secondary screens.
 * The index (menu) screen has no header; sub-screens get the standard header.
 */

import { Stack } from "expo-router";
import { Colors } from "@/constants/theme";

export default function MoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: Colors.white,
        headerTitleStyle: { fontWeight: "600" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
