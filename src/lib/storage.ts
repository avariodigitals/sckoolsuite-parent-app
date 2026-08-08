/**
 * Secure storage wrapper using expo-secure-store.
 * Stores the auth token and school connection info securely.
 */

import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "@/constants";

/**
 * Sensitive values (auth token) go in SecureStore (Keychain/Keystore).
 * Non-sensitive values (school URL, cached school info) go in AsyncStorage
 * for easier access and larger payload support.
 */

export const secureStorage = {
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, token);
  },

  async clearToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      // already gone
    }
  },
};

export const appStorage = {
  async getSchoolBaseUrl(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.SCHOOL_BASE_URL);
    } catch {
      return null;
    }
  },

  async setSchoolBaseUrl(url: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SCHOOL_BASE_URL, url);
  },

  async getSchoolInfo(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.SCHOOL_INFO);
    } catch {
      return null;
    }
  },

  async setSchoolInfo(info: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SCHOOL_INFO, info);
  },

  async getActiveChildId(): Promise<number | null> {
    try {
      const val = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_CHILD_ID);
      return val ? Number(val) : null;
    } catch {
      return null;
    }
  },

  async setActiveChildId(id: number): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_CHILD_ID, String(id));
  },

  async getPushToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
    } catch {
      return null;
    }
  },

  async setPushToken(token: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, token);
  },

  async clearAll(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.SCHOOL_BASE_URL);
    await AsyncStorage.removeItem(STORAGE_KEYS.SCHOOL_INFO);
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_CHILD_ID);
    await AsyncStorage.removeItem(STORAGE_KEYS.PUSH_TOKEN);
    await secureStorage.clearToken();
  },
};
