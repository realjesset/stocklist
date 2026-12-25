import { useLayoutEffect, useRef } from "react";

import type { Range } from "@/lib/api/queries";
import { getTier } from "@/lib/effects/quality";
import { isCalm } from "@/lib/motion";

import { easeOut, mix, sample } from "./morph";

const BEND_MS = 280;

interface Bend {
  from: readonly number[];
  /** How much of its time has passed, from 0 to 1. */
  passed: number;
  /** The time of its first frame, however long the page took to get there. */
  start?: number;
}

/**
 * When a line is to show another range, it bends from the shape it has into the other. Everything
 * else is left as React draws it: a trade only moves the end of the line, also while it bends.
 */
export const useBend = (
  levels: readonly number[],
  range: Range,
  /** Puts a shape on the page. The same function throughout. */
  onShape: (shape: readonly number[]) => void
) => {
  /** What is seen, which may be on its way from one shape to another. */
  const seenRef = useRef<{ range: Range; shape: readonly number[] }>(null);
  const bendRef = useRef<Bend>(null);

  useLayoutEffect(() => {
    const seen = seenRef.current;
    seenRef.current = { range, shape: levels };
    if (seen && seen.range !== range) {
      bendRef.current =
        isCalm() || getTier() === "low"
          ? null
          : { from: sample(seen.shape), passed: 0 };
    }

    const bend = bendRef.current;
    let frame = 0;
    if (bend) {
      const to = sample(levels);
      const draw = () => {
        const shape =
          bend.passed < 1 ? mix(bend.from, to, easeOut(bend.passed)) : levels;
        seenRef.current = { range, shape };
        onShape(shape);
      };
      const onFrame = (now: number) => {
        bend.start ??= now;
        bend.passed = Math.min(1, (now - bend.start) / BEND_MS);
        draw();
        if (bend.passed < 1) {
          frame = requestAnimationFrame(onFrame);
        } else {
          bendRef.current = null;
        }
      };
      // Before it is painted: React has just drawn the shape that it ends with.
      draw();
      frame = requestAnimationFrame(onFrame);
    }
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [levels, onShape, range]);
};
