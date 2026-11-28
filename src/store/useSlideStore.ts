import { create } from 'zustand';
import { CHAPTERS_60 } from '../data/data60';

interface SlideStore {
  currentIndex: number;
  drawerOpen: boolean;
  paperFolds: number;
  temperature: number;
  forkSplit: number; // 0..1 for s46 reality tear

  next: () => void;
  prev: () => void;
  goTo: (idx: number) => void;
  goToAct: (act: number) => void;
  setDrawerOpen: (v: boolean) => void;
  setPaperFolds: (v: number) => void;
  setTemperature: (v: number) => void;
  setForkSplit: (v: number) => void;
}

export const useSlideStore = create<SlideStore>((set) => ({
  currentIndex: 0,
  drawerOpen: false,
  paperFolds: 18,
  temperature: 0.7,
  forkSplit: 0.5,

  next: () =>
    set((s) => ({
      currentIndex: Math.min(CHAPTERS_60.length - 1, s.currentIndex + 1),
    })),
  prev: () =>
    set((s) => ({
      currentIndex: Math.max(0, s.currentIndex - 1),
    })),
  goTo: (idx) =>
    set({
      currentIndex: Math.max(0, Math.min(CHAPTERS_60.length - 1, idx)),
      drawerOpen: false,
    }),
  goToAct: (act) => {
    const idx = CHAPTERS_60.findIndex((c) => c.act === act);
    if (idx !== -1) set({ currentIndex: idx });
  },
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setPaperFolds: (paperFolds) => set({ paperFolds }),
  setTemperature: (temperature) => set({ temperature }),
  setForkSplit: (forkSplit) => set({ forkSplit }),
}));
