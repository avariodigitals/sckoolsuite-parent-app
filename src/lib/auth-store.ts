/**
 * Auth store — manages the parent's authentication state.
 * The token is persisted in SecureStore; the user profile is kept in memory
 * and refreshed on app launch.
 */

import { create } from "zustand";
import { secureStorage, appStorage } from "./storage";
import { api } from "./api";
import type { MobileLoginResponse, ParentProfile } from "@/types/api";

interface AuthState {
  token: string | null;
  user: MobileLoginResponse["user"] | null;
  profile: ParentProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Restore session from secure storage on app launch
  hydrate: () => Promise<boolean>;

  // Login with email + password against the connected school
  login: (email: string, password: string) => Promise<void>;

  // Fetch the parent's full profile (includes children)
  loadProfile: () => Promise<void>;

  // Logout and clear all stored data
  logout: () => Promise<void>;

  // Update profile in state after a successful edit
  setProfile: (profile: ParentProfile) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,

  hydrate: async () => {
    const token = await secureStorage.getToken();
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return false;
    }
    set({ token, isAuthenticated: true, isLoading: false });
    // Load profile in the background — don't block hydration
    get().loadProfile().catch(() => {
      // Token might be expired — clear it
      get().logout();
    });
    return true;
  },

  login: async (email, password) => {
    const res = await api.post<MobileLoginResponse>("/api/auth/mobile-login", {
      email,
      password,
    });
    await secureStorage.setToken(res.token);
    set({
      token: res.token,
      user: res.user,
      isAuthenticated: true,
      isLoading: false,
    });
    // Load profile immediately after login
    get().loadProfile().catch(() => {});
  },

  loadProfile: async () => {
    const profile = await api.get<ParentProfile>("/api/parent/profile");
    set({ profile });
  },

  logout: async () => {
    await appStorage.clearAll();
    set({
      token: null,
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setProfile: (profile) => set({ profile }),
}));
