'use client';
import { create } from 'zustand';
import { useQuickAddStore } from './useQuickAddStore';

export type DockPanel = 'copilot' | 'profile' | 'more';

interface DockState {
  panel: DockPanel | null;
  setPanel: (p: DockPanel | null) => void;
  /** A question another screen wants the Copilot to answer on open. The panel reads and clears it. */
  copilotPrefill: string | null;
  setCopilotPrefill: (q: string | null) => void;
}

/** Which dock sheet is open. Only one at a time; opening one closes the quick-add fan. */
export const useDockStore = create<DockState>((set) => ({
  panel: null,
  copilotPrefill: null,
  setCopilotPrefill: (copilotPrefill) => set({ copilotPrefill }),
  setPanel: (panel) => {
    if (panel) useQuickAddStore.getState().setFan(false);
    set({ panel });
  },
}));
