/** Moves on by the seconds. Returns whether there is more to come. */
type Step = (seconds: number) => boolean;

/** A frame that took longer moves things on by no more. */
const LONGEST = 0.1;

/** One loop of frames for all that moves by itself in a list. It rests while nothing does. */
export const createLoop = () => {
  const steps = new Set<Step>();
  let before = 0;
  let frame: number | undefined;
  let isStopped = false;

  const onFrame = (now: number) => {
    const seconds = Math.min(LONGEST, Math.max(0, now - before) / 1000);
    before = now;
    for (const step of steps) {
      if (!step(seconds)) {
        steps.delete(step);
      }
    }
    frame =
      steps.size > 0 && !isStopped ? requestAnimationFrame(onFrame) : undefined;
  };

  return {
    /** Calls `step` for every frame until it returns false. */
    play: (step: Step) => {
      if (isStopped) {
        return;
      }
      steps.add(step);
      if (frame === undefined) {
        before = performance.now();
        frame = requestAnimationFrame(onFrame);
      }
    },
    /** For good: the list is no longer on the page. */
    stop: () => {
      isStopped = true;
      steps.clear();
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    },
  };
};

export type Loop = ReturnType<typeof createLoop>;
