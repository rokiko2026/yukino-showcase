import { create } from 'zustand';
import { CHAPTERS_60, SlideData } from '../data/data60';

interface SlideState {
  currentIndex: number;
  freeOrbit: boolean;
  drawerOpen: boolean;
  // Interactive slide parameters
  paperFolds: number;      // s02: 0..42
  temperature: number;     // s11: 0..2.0
  forkBalance: number;     // s46: -1 (Unaligned) .. +1 (Aligned)

  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  goToAct: (act: number) => void;
  toggleFreeOrbit: () => void;
  setDrawerOpen: (open: boolean) => void;
  setPaperFolds: (v: number) => void;
  setTemperature: (v: number) => void;
  setForkBalance: (v: number) => void;
  currentSlide: () => SlideData;
}

export const useSlideStore = create<SlideState>((set, get) => ({
  currentIndex: 0,
  freeOrbit: false,
  drawerOpen: false,
  paperFolds: 14,
  temperature: 0.7,
  forkBalance: 0.15,

  next: () =>
    set((s) => ({
      currentIndex: Math.min(CHAPTERS_60.length - 1, s.currentIndex + 1),
    })),
  prev: () =>
    set((s) => ({
      currentIndex: Math.max(0, s.currentIndex - 1),
    })),
  goTo: (index) =>
    set({
      currentIndex: Math.max(0, Math.min(CHAPTERS_60.length - 1, index)),
      drawerOpen: false,
    }),
  goToAct: (act) => {
    const idx = CHAPTERS_60.findIndex((c) => c.act === act);
    if (idx !== -1) set({ currentIndex: idx });
  },
  toggleFreeOrbit: () => set((s) => ({ freeOrbit: !s.freeOrbit })),
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  setPaperFolds: (paperFolds) => set({ paperFolds }),
  setTemperature: (temperature) => set({ temperature }),
  setForkBalance: (forkBalance) => set({ forkBalance }),
  currentSlide: () => CHAPTERS_60[get().currentIndex],
}));
