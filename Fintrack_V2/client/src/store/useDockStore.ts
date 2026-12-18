'use client';
import { create } from 'zustand';
import { useQuickAddStore } from './useQuickAddStore';

export type DockPanel = 'copilot' | 'profile' | 'more';

interface DockState {
  panel: DockPanel | null;
  setPanel: (p: DockPanel | null) => void;
}

/** Which dock sheet is open. Only one at a time; opening one closes the quick-add fan. */
export const useDockStore = create<DockState>((set) => ({
  panel: null,
  setPanel: (panel) => {
    if (panel) useQuickAddStore.getState().setFan(false);
    set({ panel });
  },
}));
