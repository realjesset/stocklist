import { useSyncExternalStore } from "react";

/*
 * The symbols that were turned down in the cards. They outlive the step, so that going back for
 * another category does not bring them up again, but not the visit.
 */

let passed: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

const setPassed = (next: ReadonlySet<string>) => {
  passed = next;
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

export const pass = (symbol: string) => {
  if (!passed.has(symbol)) {
    setPassed(new Set([...passed, symbol]));
  }
};

export const unpass = (symbol: string) => {
  if (passed.has(symbol)) {
    setPassed(new Set([...passed].filter((held) => held !== symbol)));
  }
};

export const forgetPassed = () => {
  if (passed.size > 0) {
    setPassed(new Set());
  }
};

/** The same set until a symbol is passed or let back in. */
export const usePassed = () => useSyncExternalStore(subscribe, () => passed);
