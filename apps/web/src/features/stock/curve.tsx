import { memo, useCallback, useRef } from "react";
import type { RefObject } from "react";

import type { Range } from "@/lib/api/queries";
import type { Move } from "@/lib/stocks/figures";

import { useBend } from "./use-bend";

/** The square that charts are drawn on, before it is stretched over their box. */
const SIZE = 100;

const round = (value: number) => Math.round(value * 100) / 100;

const lineThrough = (levels: readonly number[]) =>
  // A single price is a level line.
  (levels.length === 1 ? [...levels, ...levels] : levels)
    .map((level, index, all) => {
      const x = round((index / (all.length - 1)) * SIZE);
      return `${x} ${round(level)}`;
    })
    .join("L");

const strokeOf = (line: string) => `M${line}`;
const areaOf = (line: string) => `M${line}L${SIZE} ${SIZE}L0 ${SIZE}Z`;

/** A line through evenly spaced levels, with the shading under it. */
export const Curve = memo(
  ({
    endRef,
    levels,
    move,
    range,
    width,
  }: {
    /** What sits at the end of the line, placed by its `top` in percent. */
    endRef?: RefObject<HTMLElement | null>;
    /** From 0 at the top to 100. The same array for as long as they are the same. */
    levels: readonly number[];
    move: Move;
    range: Range;
    width: number;
  }) => {
    const areaRef = useRef<SVGPathElement>(null);
    const strokeRef = useRef<SVGPathElement>(null);

    const onShape = useCallback(
      (shape: readonly number[]) => {
        const line = lineThrough(shape);
        areaRef.current?.setAttribute("d", areaOf(line));
        strokeRef.current?.setAttribute("d", strokeOf(line));
        if (endRef?.current) {
          endRef.current.style.top = `${shape.at(-1) ?? 0}%`;
        }
      },
      [endRef]
    );
    useBend(levels, range, onShape);

    const line = lineThrough(levels);
    return (
      <>
        <path
          ref={areaRef}
          d={areaOf(line)}
          fill={`url(#chart-fade-${move.dir})`}
        />
        <path
          ref={strokeRef}
          d={strokeOf(line)}
          fill="none"
          stroke="currentColor"
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </>
    );
  }
);
Curve.displayName = "Curve";
