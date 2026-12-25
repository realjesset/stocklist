import { cn } from "cn";
import { memo } from "react";

import { StockLogo } from "@/components/stock-logo";
import { vars } from "@/features/getting-started/orbit/looks";

const WAVES = 24;
const WAVE = 100;
/** Up and down along twice the width, so that it can move. The same as on the watchlist. */
const CREST = `M0 8${Array.from(
  { length: WAVES },
  (_, index) =>
    `Q${(index + 0.25) * WAVE} 1 ${(index + 0.5) * WAVE} 8T${(index + 1) * WAVE} 8`
).join("")}`;

/** The most that a large window has room for. The stylesheet leaves some out on a small one. */
const MOST = 12;
/** Between the left of one and that of the next. */
const STEP_REM = 3.25;

/**
 * The waterline, with the latest of the watchlist floating on it: one that is added comes up
 * from below to the others. Everything under it scrolls away behind the wave.
 */
export const Surface = memo(({ symbols }: { symbols: readonly string[] }) => (
  <div className="relative mt-3 h-8">
    <p
      className={cn(
        "absolute right-0 bottom-4 text-xs leading-tight font-bold tabular-nums",
        // A small window only has room for the logos.
        symbols.length > 0 && "max-md:sr-only"
      )}
    >
      {symbols.length === 0
        ? "Nothing on your watchlist yet"
        : `${symbols.length} on your watchlist`}
    </p>
    <div
      aria-hidden="true"
      className="dive-crest-box pointer-events-none absolute inset-x-[-50vw] -bottom-2 h-4"
    >
      <svg
        // Stirred by whatever comes up or goes down.
        key={symbols.length}
        viewBox={`0 0 ${WAVES * WAVE} 16`}
        preserveAspectRatio="none"
        className="dive-crest absolute top-0 left-0 h-4 w-[200%] max-lg:w-[400%]"
      >
        <path d={`${CREST}V-1H0Z`} className="dive-air" />
        <path
          d={CREST}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
    <ul
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-4 h-10"
    >
      {symbols.slice(0, MOST).map((symbol, index) => (
        <li
          key={symbol}
          style={vars({
            "--wait": `${index * 30}ms`,
            "--x": `${index * STEP_REM}rem`,
          })}
          className="dive-float absolute top-0 left-0 grid"
        >
          <StockLogo
            symbol={symbol}
            className="dive-logo dive-rise size-10 rounded-full"
          />
        </li>
      ))}
    </ul>
  </div>
));
Surface.displayName = "Surface";
