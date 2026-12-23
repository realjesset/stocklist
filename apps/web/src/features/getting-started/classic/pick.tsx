import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * A row that is one checkbox: the whole of it is the target. Picked, it is ticked and filled.
 * Its text lines up with the page's, and the fill reaches past it on both sides.
 */
export const Pick = ({
  checked,
  children,
  className,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onChange: () => void;
}) => (
  <label
    className={cn(
      "group/pick relative -mx-3 flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 select-none hover:bg-muted active:translate-y-px has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-60 motion-reduce:transition-none dark:has-checked:[--muted-foreground:color-mix(in_oklch,var(--foreground)_80%,transparent)]",
      className
    )}
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      // As large as the row, so that the browser scrolls all of it clear of the bar below.
      className="peer absolute inset-0 m-0 size-full cursor-pointer scroll-mt-24 scroll-mb-28 opacity-0 lg:scroll-mt-32"
    />
    <span
      aria-hidden="true"
      className="grid size-6 shrink-0 place-items-center rounded-md border-2 border-muted-foreground/70 bg-background text-primary-foreground transition-colors duration-150 peer-checked:border-primary peer-checked:bg-primary motion-reduce:transition-none"
    >
      <HugeiconsIcon
        icon={Tick02Icon}
        strokeWidth={3}
        className="size-4 scale-0 transition-transform duration-150 group-has-checked/pick:scale-100 motion-reduce:transition-none"
      />
    </span>
    {children}
  </label>
);
