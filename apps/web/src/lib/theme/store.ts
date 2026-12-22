import { useSyncExternalStore } from "react";

export type Skin = "classic" | "dither";
export type Mode = "light" | "dark";

export interface Theme {
  mode: Mode;
  skin: Skin;
}

interface ThemeState {
  /** What the document shows now. */
  applied: Theme;
  /** What the user picked. It runs ahead of `applied` while a transition plays. */
  selected: Theme;
}

// index.html reads the same key before first paint.
const STORAGE_KEY = "stocklist-theme";

const readDocumentTheme = (): Theme => {
  const root = document.documentElement;
  return {
    mode: root.classList.contains("dark") ? "dark" : "light",
    skin: root.dataset.skin === "dither" ? "dither" : "classic",
  };
};

const initial = readDocumentTheme();
let state: ThemeState = { applied: initial, selected: initial };
const listeners = new Set<() => void>();

const setState = (next: ThemeState) => {
  state = next;
  for (const listener of listeners) {
    listener();
  }
};

/** Calls `listener` whenever the selected or the applied theme changes. */
export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getThemeState = () => state;

export const otherMode = (mode: Mode): Mode =>
  mode === "dark" ? "light" : "dark";

export const isSameTheme = (a: Theme, b: Theme) =>
  a.skin === b.skin && a.mode === b.mode;

/** Records the choice. The document keeps its theme until `applyTheme`. */
export const selectTheme = (theme: Theme) => {
  setState({ ...state, selected: theme });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
};

/** Puts the theme on the document: the skin as `data-skin`, the mode as the `dark` class. */
export const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.dataset.skin = theme.skin;
  root.classList.toggle("dark", theme.mode === "dark");
  setState({ ...state, applied: theme });
};

const getSelectedTheme = () => state.selected;
const getAppliedTheme = () => state.applied;

export const useSelectedTheme = () =>
  useSyncExternalStore(subscribeTheme, getSelectedTheme);

export const useAppliedTheme = () =>
  useSyncExternalStore(subscribeTheme, getAppliedTheme);
