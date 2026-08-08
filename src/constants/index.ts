/**
 * App-wide constants
 */

// Secure storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: "auth_token",
  SCHOOL_BASE_URL: "school_base_url",
  SCHOOL_INFO: "school_info",
  ACTIVE_CHILD_ID: "active_child_id",
  PUSH_TOKEN: "push_token",
} as const;

// Central registry for school-code resolution
export const REGISTRY_BASE_URL =
  (Constants.expoConfig?.extra as any)?.registryBaseUrl ?? "https://registry.sckoolsuite.com";

// Central push relay
export const PUSH_RELAY_URL =
  (Constants.expoConfig?.extra as any)?.pushRelayUrl ?? "https://push.sckoolsuite.com";

// App version (from app.json)
export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";

// Default timeout for API calls
export const API_TIMEOUT_MS = 30_000;

import Constants from "expo-constants";
