/*
 * What comes along from the page before. That page says which category the carousel is to open
 * on, and that holds whatever becomes of the rest. Where the device can, an object of it comes
 * too, on a canvas of its own over both pages: the carousel keeps its hero hidden and tells the
 * guest where that is. Once the guest is in the very same place, the hero is shown and the guest
 * goes, in one frame.
 */

/** Where the hero is seen in the window, in pixels, and how it is turned. */
export interface Stand {
  /** Its radius, as large as it is seen. */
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

/** The category that the carousel is to open on. */
let expected: string | undefined;
let guest: Guest | undefined;
let timer: number | undefined;
let hosts = 0;

/** The object goes. What the carousel opens on stays as it was said. */
export const dismissGuest = () => {
  window.clearTimeout(timer);
  const leaving = guest;
  guest = undefined;
  leaving?.leave();
};

/** For the page before: the carousel that comes next opens on this category. */
export const expectGuest = (id: string) => {
  expected = id;
};

/** Nothing comes along any more: the next carousel opens where it would by itself. */
export const forgetGuest = () => {
  expected = undefined;
  dismissGuest();
};

export const bringGuest = (next: Guest) => {
  dismissGuest();
  guest = next;
  timer = window.setTimeout(dismissGuest, STAY);
};

export const guestOf = (id: string | undefined) =>
  guest?.id === id ? guest : undefined;

/** The category that is on its way, if any: with an object of it or without. */
export const guestId = () => expected;

/** For the page that takes it over: all of it ends when that goes. Returns what ends it. */
export const hostGuest = () => {
  hosts += 1;
  return () => {
    hosts -= 1;
    // Not at once: in development, React takes every effect back once and runs it again.
    window.setTimeout(() => {
      if (hosts === 0) {
        forgetGuest();
      }
    }, 0);
  };
};
