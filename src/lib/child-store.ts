/**
 * Active child store — tracks which child the parent is currently viewing.
 * Parents may have multiple children; this persists the selection across launches.
 */

import { create } from "zustand";
import { appStorage } from "./storage";
import type { Child } from "@/types/api";

interface ChildState {
  activeChild: Child | null;
  children: Child[];
  isLoading: boolean;

  setChildren: (children: Child[]) => Promise<void>;
  setActiveChild: (child: Child) => Promise<void>;
  hydrate: (children: Child[]) => Promise<void>;
}

export const useChildStore = create<ChildState>((set) => ({
  activeChild: null,
  children: [],
  isLoading: true,

  setChildren: async (children) => {
    set({ children, isLoading: false });
  },

  setActiveChild: async (child) => {
    await appStorage.setActiveChildId(child.id);
    set({ activeChild: child });
  },

  hydrate: async (children) => {
    const savedId = await appStorage.getActiveChildId();
    const active = children.find((c) => c.id === savedId) ?? children[0] ?? null;
    if (active) {
      await appStorage.setActiveChildId(active.id);
    }
    set({ children, activeChild: active, isLoading: false });
  },
}));
