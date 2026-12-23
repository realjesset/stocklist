import "./waiting.css";
import { cn } from "cn";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  averageClass,
  changeClass,
  performanceBar,
  performanceCounts,
  performanceTop,
  priceClass,
} from "./lines";

/** How long the wave takes to run down a window. */
const DOWN_MS = 1100;
/** How long one wave is: the duration in waiting.css. */
const WAVE_MS = 2800;

export const PERFORMANCE_LABEL = "Avg change";

/** On a figure that takes the place of its bar: it fades in. */
export const over = "waiting-over";

/** Whether it has been true at any time. */
export const useEver = (now: boolean) => {
  const [ever, setEver] = useState(now);
  if (now && !ever) {
    setEver(true);
  }
  return ever;
};

/** Whether something was waited for at any time: only then does it come in over bars. */
export const useWaited = useEver;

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

/** Blank lines are drawn alone among rows that are there, or as part of a row that is not. */
interface BlankProps {
  alone?: boolean;
}

/** A stock's price and its change. */
export const BlankFigures = ({ alone = false }: BlankProps) => (
  <>
    <span className={priceClass}>
      <Bar late={alone} className="w-16" />
    </span>
    <span className={changeClass}>
      <Bar late={alone} className="w-11" />
    </span>
  </>
);

/** How a category did: all of it but the label. */
export const BlankPerformance = ({ alone = false }: BlankProps) => {
  const Part = alone ? Wave : "span";

  return (
    <>
      <span className={performanceTop}>
        {PERFORMANCE_LABEL}
        <span className={averageClass}>
          <Part className="inline-block">
            <Bar late={alone} className="w-14" />
          </Part>
        </span>
      </span>
      <Part className={performanceBar}>
        <Bar late={alone} className="h-auto grow" />
      </Part>
      <Part className={performanceCounts}>
        <span>
          <Bar late={alone} className="w-7" />
        </span>
        <span>
          <Bar late={alone} className="w-10" />
        </span>
      </Part>
    </>
  );
};
