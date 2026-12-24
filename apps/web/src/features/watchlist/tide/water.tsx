import { vars } from "@/features/getting-started/orbit/looks";
import { FLOWER } from "@/lib/theme/flower";

import { SUN } from "./float";
import type { Settled } from "./float";

const WAVES = 24;
const WAVE = 100;
/** Up and down along the whole of it, twice as wide as the scene so that it can move. */
const CREST = `M0 8${Array.from(
  { length: WAVES },
  (_, index) =>
    `Q${(index + 0.25) * WAVE} 1 ${(index + 0.5) * WAVE} 8T${(index + 1) * WAVE} 8`
).join("")}`;

const rungName = new Intl.NumberFormat("en-US", {
  signDisplay: "always",
  style: "percent",
});

/** What the stocks float in: the sea up to the line, the round heights, and the sun. */
export const Water = ({
  average,
  partial,
  tide: { line, rungs, stacked, sun },
  turn,
}: {
  /** Written on the sun, which stands at the average. */
  average: string;
  /** Not every change is in yet: it is the average of the others. */
  partial: boolean;
  tide: Settled;
  /** With another one of these, the water stirs and the sun turns. */
  turn: string;
}) => (
  <div aria-hidden="true" className="pointer-events-none">
    <div
      style={vars({ "--y": `${line}px` })}
      className="tide-sea absolute top-0 bottom-0 left-0"
    >
      <svg
        key={turn}
        viewBox={`0 0 ${WAVES * WAVE} 16`}
        preserveAspectRatio="none"
        className="tide-crest absolute -top-2 left-0 h-4 w-[200%] max-lg:w-[400%]"
      >
        <path d={`${CREST}V16H0Z`} className="tide-fill" />
        <path
          d={CREST}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {!stacked && (
        <span className="absolute top-2.5 left-2 text-xs font-bold text-white tabular-nums lg:left-4">
          0%
        </span>
      )}
    </div>
    {rungs.map(({ change, y }) => (
      <div
        key={change}
        data-under={change < 0 ? "" : undefined}
        style={vars({ "--y": `${y}px` })}
        className="tide-rung absolute top-0 left-0 border-t border-dashed"
      >
        <span className="absolute bottom-0.5 left-2 text-xs font-bold tabular-nums lg:left-4">
          {rungName.format(change).replace("-", "−")}
        </span>
      </div>
    ))}
    {sun && (
      <div
        style={vars({
          "--x": `${sun.x}px`,
          "--y": `${sun.y}px`,
          height: `${SUN}rem`,
          width: `${SUN}rem`,
        })}
        className="tide-place tide-sun absolute top-0 left-0 grid place-items-center text-center"
      >
        <svg
          key={turn}
          viewBox="0 0 24 24"
          className="absolute inset-0 overflow-visible"
        >
          <path d={FLOWER} />
        </svg>
        <span className="relative text-xs leading-tight font-bold tabular-nums">
          {partial ? "So far" : "Average"}
          <span className="block text-sm">{average}</span>
        </span>
      </div>
    )}
  </div>
);
