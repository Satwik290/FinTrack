'use client';
import { create } from 'zustand';

export type QuickKind = 'payment' | 'budget' | 'stock' | 'fund' | 'sip' | 'asset' | 'loan' | 'policy';

interface QuickAddState {
  kind: QuickKind | null;
  fanOpen: boolean;
  open: (kind: QuickKind) => void;
  close: () => void;
  setFan: (v: boolean) => void;
}

/** What the dock's quick-add has open: the fan of buttons, or one form in the shared sheet. */
export const useQuickAddStore = create<QuickAddState>((set) => ({
  kind: null,
  fanOpen: false,
  open: (kind) => set({ kind, fanOpen: false }),
  close: () => set({ kind: null }),
  setFan: (fanOpen) => set({ fanOpen }),
}));
