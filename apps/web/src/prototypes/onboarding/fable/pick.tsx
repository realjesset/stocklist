import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import type { ChangeEventHandler, ReactNode } from "react";

// A tick on the pixel skin's 12x12 grid, in 2x2 blocks.
const PIXEL_TICK =
  "M1 5h2v2h-2zM3 7h2v2h-2zM5 5h2v2h-2zM7 3h2v2h-2zM9 1h2v2h-2z";

const tick =
  "col-start-1 row-start-1 size-4 scale-0 transition-transform duration-150 group-has-checked/pick:scale-100 motion-reduce:transition-none dither:ease-[steps(2)]";

/**
 * A row that is one checkbox: the whole of it is the target. Picked, it is ticked and filled,
 * and in the pixel skin outlined in ink. Its text lines up with the page's, and the fill
 * reaches past it on both sides.
 */
export const Pick = ({
  checked,
  children,
  className,
  onChange,
  trailing,
  ...rest
}: {
  checked: boolean;
  children: ReactNode;
  className?: string;
  "data-row"?: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  /** Stays in place while the rest of the row appears. */
  trailing?: ReactNode;
}) => (
  <label
    {...rest}
    className={cn(
      "fable-pick group/pick relative -mx-3 flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 border-transparent px-3 py-1.5 transition-colors duration-150 select-none hover:bg-muted active:translate-y-px has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50 motion-reduce:transition-none dither:py-2 dither:duration-100 dither:ease-[steps(2)] dither:has-checked:border-border dither:has-checked:bg-card",
      className
    )}
  >
    <span data-fade="" className="flex min-w-0 flex-1 items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="grid size-6 shrink-0 place-items-center rounded-md border-2 border-muted-foreground/70 bg-background text-primary-foreground transition-colors duration-150 peer-checked:border-primary peer-checked:bg-primary motion-reduce:transition-none dither:rounded-sm dither:border-border dither:duration-100 dither:ease-[steps(2)] dither:peer-checked:border-border"
      >
        <HugeiconsIcon
          icon={Tick02Icon}
          strokeWidth={3}
          className={cn(tick, "dither:hidden")}
        />
        <svg
          viewBox="0 0 12 12"
          fill="currentColor"
          shapeRendering="crispEdges"
          className={cn(tick, "hidden dither:block")}
        >
          <path d={PIXEL_TICK} />
        </svg>
      </span>
      {children}
    </span>
    {trailing}
  </label>
);
