import { useSyncExternalStore } from "react";

/*
 * Whether the search dialog is open. It is kept apart from the dialog, whose code comes after the
 * page: a press before that is not lost, and opens it once it is there.
 */

let isOpen = false;
const listeners = new Set<() => void>();

export const isSearchOpen = () => isOpen;

export const setSearchOpen = (next: boolean) => {
  isOpen = next;
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSearchOpen = () =>
  useSyncExternalStore(subscribe, isSearchOpen);
