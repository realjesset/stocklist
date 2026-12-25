import { memo, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { Range } from "@/lib/api/queries";
import { getTier } from "@/lib/effects/quality";
import { isCalm } from "@/lib/motion";
import type { Move } from "@/lib/stocks/figures";

import { easeOut, mix, sample } from "./morph";

/** The square that charts are drawn on, before it is stretched over their box. */
const SIZE = 100;
const MORPH_MS = 280;
/** `easeOut`, for what the browser moves along with the line. */
const EASE_OUT = "cubic-bezier(0.33, 1, 0.68, 1)";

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

/**
 * A line through evenly spaced levels, with the shading under it. When it is to show another
 * range, it bends from the one shape into the other. Everything else is drawn at once: a trade
 * only moves its end.
 */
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
    /** What is seen, which may be on its way from one shape to another. */
    const seenRef = useRef<{ levels: readonly number[]; range: Range }>(null);
    /** Set for as long as it bends. A trade in between only moves where it bends to. */
    const bendRef = useRef<{ from: readonly number[]; start?: number }>(null);

    useLayoutEffect(() => {
      const seen = seenRef.current;
      seenRef.current = { levels, range };
      if (seen && seen.range !== range && !isCalm() && getTier() !== "low") {
        const from = sample(seen.levels);
        bendRef.current = { from };
        endRef?.current?.animate(
          { offset: 0, top: `${from.at(-1) ?? 0}%` },
          { duration: MORPH_MS, easing: EASE_OUT }
        );
      }

      const bend = bendRef.current;
      let frame = 0;
      if (bend) {
        const to = sample(levels);
        const draw = (now?: number) => {
          // It starts with the first frame, however long the page took to get there.
          bend.start ??= now;
          const passed =
            now === undefined || bend.start === undefined
              ? 0
              : (now - bend.start) / MORPH_MS;
          const isDone = passed >= 1;
          const shape = isDone ? levels : mix(bend.from, to, easeOut(passed));
          const line = lineThrough(shape);
          areaRef.current?.setAttribute("d", areaOf(line));
          strokeRef.current?.setAttribute("d", strokeOf(line));
          seenRef.current = { levels: shape, range };
          if (isDone) {
            bendRef.current = null;
          } else {
            frame = requestAnimationFrame(draw);
          }
        };
        draw(bend.start === undefined ? undefined : performance.now());
      }
      return () => {
        cancelAnimationFrame(frame);
      };
    }, [endRef, levels, range]);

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
