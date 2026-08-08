/**
 * School store — manages the connected school's base URL and metadata.
 * A parent connects to exactly one school deployment at a time.
 */

import { create } from "zustand";
import { appStorage } from "./storage";
import { fetchSchoolInfo } from "./api";
import type { SchoolInfo } from "@/types/api";

interface SchoolState {
  baseUrl: string | null;
  schoolInfo: SchoolInfo | null;
  isConnecting: boolean;
  isConnected: boolean;

  // Restore saved school connection on app launch
  hydrate: () => Promise<void>;

  // Connect to a school by its base URL (fetches school info)
  connect: (baseUrl: string) => Promise<SchoolInfo>;

  // Disconnect from the current school
  disconnect: () => Promise<void>;

  // Refresh school info (e.g. after feature flag changes)
  refreshInfo: () => Promise<void>;
}

export const useSchoolStore = create<SchoolState>((set, get) => ({
  baseUrl: null,
  schoolInfo: null,
  isConnecting: false,
  isConnected: false,

  hydrate: async () => {
    const savedUrl = await appStorage.getSchoolBaseUrl();
    if (savedUrl) {
      const savedInfo = await appStorage.getSchoolInfo();
      let info: SchoolInfo | null = null;
      if (savedInfo) {
        try {
          info = JSON.parse(savedInfo);
        } catch {
          info = null;
        }
      }
      set({
        baseUrl: savedUrl,
        schoolInfo: info,
        isConnected: true,
      });
      // Refresh info in background to catch any changes
      get().refreshInfo().catch(() => {});
    }
  },

  connect: async (baseUrl: string) => {
    set({ isConnecting: true });
    try {
      const info = await fetchSchoolInfo(baseUrl);
      await appStorage.setSchoolBaseUrl(baseUrl);
      await appStorage.setSchoolInfo(JSON.stringify(info));
      set({
        baseUrl: baseUrl,
        schoolInfo: info,
        isConnecting: false,
        isConnected: true,
      });
      return info as SchoolInfo;
    } catch (err) {
      set({ isConnecting: false });
      throw err;
    }
  },

  disconnect: async () => {
    await appStorage.clearAll();
    set({
      baseUrl: null,
      schoolInfo: null,
      isConnecting: false,
      isConnected: false,
    });
  },

  refreshInfo: async () => {
    const { baseUrl } = get();
    if (!baseUrl) return;
    try {
      const info = await fetchSchoolInfo(baseUrl);
      await appStorage.setSchoolInfo(JSON.stringify(info));
      set({ schoolInfo: info });
    } catch {
      // offline or school unreachable — keep cached info
    }
  },
}));
