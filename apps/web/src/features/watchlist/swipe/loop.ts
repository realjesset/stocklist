/* One loop of frames for all that moves by itself. It rests while nothing does. */

/** Moves on by the seconds. Returns whether there is more to come. */
type Step = (seconds: number) => boolean;

/** A frame that took longer moves things on by no more. */
const LONGEST = 0.1;

const steps = new Set<Step>();
let before: number | undefined;

const onFrame = (now: number) => {
  const seconds = Math.min(LONGEST, Math.max(0, now - (before ?? now)) / 1000);
  before = now;
  for (const step of steps) {
    if (!step(seconds)) {
      steps.delete(step);
    }
  }
  if (steps.size > 0) {
    requestAnimationFrame(onFrame);
  } else {
    before = undefined;
  }
};

/** Calls `step` for every frame until it returns false. */
export const play = (step: Step) => {
  if (steps.size === 0) {
    before = performance.now();
    requestAnimationFrame(onFrame);
  }
  steps.add(step);
};
