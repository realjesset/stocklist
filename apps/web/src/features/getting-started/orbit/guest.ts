/*
 * An object that comes along from the page before, on a canvas of its own over both pages. The
 * carousel keeps its hero hidden and tells the guest where that is. Once the guest is in the very
 * same place, the hero is shown and the guest goes, in one frame.
 */

/** Where the hero is in the window, in pixels, and how it is turned. */
export interface Stand {
  /** Its radius. */
  size: number;
  /** In radians. */
  turn: readonly [number, number, number];
  x: number;
  y: number;
  /** How far it is in front of the page. */
  z: number;
}

export interface Guest {
  /** What its own motion goes by, for the hero to go on from. */
  clock: () => number;
  /** Goes there. True once it is there. */
  follow: (stand: Stand) => boolean;
  /** The category that it is. */
  id: string;
  leave: () => void;
}

/** For a carousel that does not come: the longest that a guest stays, in milliseconds. */
const STAY = 8000;

let guest: Guest | undefined;
let timer: number | undefined;
let hosts = 0;

export const dismissGuest = () => {
  window.clearTimeout(timer);
  const leaving = guest;
  guest = undefined;
  leaving?.leave();
};

export const bringGuest = (next: Guest) => {
  dismissGuest();
  guest = next;
  timer = window.setTimeout(dismissGuest, STAY);
};

export const guestOf = (id: string | undefined) =>
  guest?.id === id ? guest : undefined;

/** The category that is on its way, if any. */
export const guestId = () => guest?.id;

/** For the page that takes it over: the guest goes when that does. Returns what ends it. */
export const hostGuest = () => {
  hosts += 1;
  return () => {
    hosts -= 1;
    // Not at once: in development, React takes every effect back once and runs it again.
    window.setTimeout(() => {
      if (hosts === 0) {
        dismissGuest();
      }
    }, 0);
  };
};
