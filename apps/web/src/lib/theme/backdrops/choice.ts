import { useSyncExternalStore } from "react";

import { candles } from "./candles";
import { chart } from "./chart";
import { heatmap } from "./heatmap";
import type { Backdrop } from "./shared";
import { skyline } from "./skyline";
import { tape } from "./tape";

/*
 * Which backdrop the dither skin shows while several are on trial. This file, the picker
 * that sets it (components/theme/backdrop-picker.tsx) and the losing backdrops go once one
 * is chosen.
 */

export const BACKDROPS = {
  candles,
  chart,
  heatmap,
  skyline,
  tape,
} satisfies Record<string, Backdrop>;

export type BackdropId = keyof typeof BACKDROPS;

export const BACKDROP_CHOICES: readonly { id: BackdropId; label: string }[] = [
  { id: "candles", label: "Candles" },
  { id: "chart", label: "Chart" },
  { id: "tape", label: "Tape" },
  { id: "heatmap", label: "Heatmap" },
  { id: "skyline", label: "Skyline" },
];

const STORAGE_KEY = "stocklist-backdrop";
const DEFAULT_BACKDROP: BackdropId = "candles";

export const isBackdropId = (value: unknown): value is BackdropId =>
  BACKDROP_CHOICES.some((choice) => choice.id === value);

const readSaved = (): BackdropId => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isBackdropId(saved) ? saved : DEFAULT_BACKDROP;
  } catch {
    // Storage is blocked: the default shows.
    return DEFAULT_BACKDROP;
  }
};

let current = readSaved();
const listeners = new Set<() => void>();

export const subscribeBackdrop = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getBackdrop = () => current;

export const setBackdrop = (id: BackdropId) => {
  current = id;
  for (const listener of listeners) {
    listener();
  }
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
};

export const useBackdrop = () =>
  useSyncExternalStore(subscribeBackdrop, getBackdrop);
