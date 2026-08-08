/**
 * Root layout — handles app bootstrap:
 * - Hydrates school + auth stores from secure storage
 * - Sets up React Query
 * - Handles incoming deep links (sckoolsuite://connect?host=...)
 * - Routes to discovery / login / tabs based on state
 */

import { Slot, useRouter, useRootNavigationState } from "expo-router";
import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSchoolStore } from "@/lib/school-store";
import { useAuthStore } from "@/lib/auth-store";
import { QueryProvider } from "@/lib/query-provider";
import { Colors } from "@/constants/theme";
import { normaliseUrl } from "@/lib/utils";
import { LoadingSpinner } from "@/components/ui";
import { registerForPushNotifications, setupNotificationListeners } from "@/lib/notifications";

export default function RootLayout() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  const schoolHydrate = useSchoolStore((s) => s.hydrate);
  const authHydrate = useAuthStore((s) => s.hydrate);
  const isSchoolConnected = useSchoolStore((s) => s.isConnected);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const connect = useSchoolStore((s) => s.connect);

  const [bootDone, setBootDone] = useState(false);

  // Boot: hydrate stores on first launch
  useEffect(() => {
    (async () => {
      await schoolHydrate();
      await authHydrate();
      setBootDone(true);
    })();
  }, []);

  // Handle deep links: sckoolsuite://connect?host=https://school.vercel.app
  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleDeepLink(url);
    });

    // Check for initial link (app opened via link)
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    return () => subscription.remove();
  }, []);

  function handleDeepLink(url: string) {
    try {
      const parsed = Linking.parse(url);
      if (parsed.scheme === "sckoolsuite" && parsed.hostname === "connect") {
        const host = parsed.queryParams?.host;
        if (typeof host === "string") {
          const cleanUrl = normaliseUrl(host);
          connect(cleanUrl)
            .then(() => {
              router.replace("/login");
            })
            .catch(() => {
              // Connection failed — navigate to discovery with error
              router.replace("/discover");
            });
        }
      }
    } catch {
      // ignore malformed links
    }
  }

  // Route based on state after boot
  useEffect(() => {
    if (!bootDone || !rootNavigationState?.key) return;

    if (!isSchoolConnected) {
      router.replace("/discover");
    } else if (!isAuthenticated) {
      router.replace("/login");
    } else {
      router.replace("/tabs");
      // Register for push notifications after authenticated
      registerForPushNotifications().catch(() => {});
    }
  }, [bootDone, isSchoolConnected, isAuthenticated, rootNavigationState?.key]);

  // Set up notification listeners (for tap-to-navigate)
  useEffect(() => {
    const cleanup = setupNotificationListeners((url) => {
      // Navigate to the URL from the notification data
      try {
        router.push(url as any);
      } catch {
        // ignore invalid URLs
      }
    });
    return cleanup;
  }, []);

  if (!bootDone) {
    return (
      <View style={styles.bootContainer}>
        <LoadingSpinner label="Loading SckoolSuite..." />
      </View>
    );
  }

  return (
    <QueryProvider>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StatusBar style="light" />
        <Slot />
      </SafeAreaView>
    </QueryProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  bootContainer: { flex: 1, backgroundColor: Colors.background },
});
