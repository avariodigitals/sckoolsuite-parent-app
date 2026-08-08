/**
 * Push notification registration.
 *
 * Flow:
 * 1. Get FCM/APNS token via expo-notifications
 * 2. Register it with the connected school's backend (POST /api/parent/device)
 * 3. The school's backend can then send push via the central push relay
 *
 * The central relay model:
 * - One Firebase project for the mobile app (owned by SckoolSuite)
 * - Each school's backend calls the relay to send pushes
 * - The relay holds the FCM credentials and talks to FCM once
 */

import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { api } from "./api";
import { appStorage } from "./storage";
import { PUSH_RELAY_URL } from "@/constants";

// Set up notification handler for foreground notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Register for push notifications.
 * Called after login when the user is authenticated.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  // Check if we already have a token stored
  const existingToken = await appStorage.getPushToken();
  if (existingToken) {
    // Re-register with backend in case the school was switched
    await registerWithBackend(existingToken).catch(() => {});
    return existingToken;
  }

  // Android: create notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "SckoolSuite Notifications",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#0B1F4D",
    });
  }

  // Request permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") {
    return null;
  }

  // Get the Expo push token
  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;
    if (!projectId) {
      console.warn("[push] No EAS projectId found — push notifications disabled");
      return null;
    }

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await appStorage.setPushToken(token);
    await registerWithBackend(token).catch(() => {});
    return token;
  } catch (err) {
    console.warn("[push] Failed to get push token:", err);
    return null;
  }
}

/**
 * Register the push token with the connected school's backend.
 * The backend stores this token and uses the central relay to send pushes.
 */
async function registerWithBackend(pushToken: string): Promise<void> {
  await api.post("/api/parent/device", {
    fcmToken: pushToken,
    platform: Platform.OS,
  });
}

/**
 * Set up notification listeners for foreground and tap handling.
 * Returns a cleanup function.
 */
export function setupNotificationListeners(
  onNotificationTap?: (url?: string) => void,
): () => void {
  const receivedListener = Notifications.addNotificationReceivedListener((notification) => {
    // Notification received while app is in foreground — the handler above
    // controls whether it's shown. Nothing else to do here.
    console.log("[push] Notification received:", notification.request.content.title);
  });

  const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
    const url = response.notification.request.content.data?.url;
    if (typeof url === "string" && onNotificationTap) {
      onNotificationTap(url);
    }
  });

  return () => {
    receivedListener.remove();
    responseListener.remove();
  };
}
