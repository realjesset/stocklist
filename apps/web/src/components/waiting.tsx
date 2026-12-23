import "./waiting.css";
import { cn } from "cn";
import type { ReactNode } from "react";

/* What stands in for text that is still loading. */

/** How long the wave takes to run down a window. */
const DOWN_MS = 1100;
/** How long one wave is: the duration in waiting.css. */
const WAVE_MS = 2800;

/** On a figure that takes the place of its bar: it fades in. */
export const over = "waiting-over";

/**
 * Sets a wave by the page's clock and by how far down the page it is. Whatever waits is then
 * part of the one wave, whenever it came.
 */
const inStep = (element: HTMLElement | null) => {
  if (!element) {
    return;
  }
  const { top } = element.getBoundingClientRect();
  const later = ((top + window.scrollY) / window.innerHeight) * DOWN_MS;
  for (const wave of element.getAnimations()) {
    // A whole wave early: the same place in it, and none has to wait for its first.
    wave.startTime = (later % WAVE_MS) - WAVE_MS;
  }
};

/** What dims together as the wave goes by: a row, or bars among text that is there. */
export const Wave = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => (
  <span
    ref={inStep}
    aria-hidden="true"
    className={cn("waiting-wave", className)}
  >
    {children}
  </span>
);

/**
 * A line of text that is on its way. It is as high as a capital letter and sits on the
 * baseline, so it goes into the line the text will be in and leaves that the same size.
 */
export const Bar = ({
  className,
  late = false,
}: {
  className?: string;
  /** Among text that is there: it shows only if the wait is longer than a moment. */
  late?: boolean;
}) => (
  <span
    className={cn(
      "inline-block h-[0.7em] max-w-full rounded-full bg-(--waiting) align-baseline",
      late && "waiting-late",
      className
    )}
  />
);
