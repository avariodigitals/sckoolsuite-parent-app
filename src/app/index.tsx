/**
 * Root index — redirects to the appropriate screen based on auth state.
 * This route exists so Expo Router has a valid "/" route on initial load.
 * The actual routing logic lives in _layout.tsx's useEffect, but we need
 * this file to prevent "Unmatched Route" errors on cold start.
 */

import { Redirect } from "expo-router";
import { useSchoolStore } from "@/lib/school-store";
import { useAuthStore } from "@/lib/auth-store";

export default function Index() {
  const isSchoolConnected = useSchoolStore((s) => s.isConnected);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isSchoolConnected) return <Redirect href="/discover" />;
  if (!isAuthenticated) return <Redirect href="/login" />;
  return <Redirect href="/tabs" />;
}
