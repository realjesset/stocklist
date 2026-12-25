import type { ReactNode } from "react";

/** A key of the keyboard, as it looks on one. */
export const Key = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-md bg-muted px-1.5 font-sans text-xs text-muted-foreground">
    {children}
  </kbd>
);
