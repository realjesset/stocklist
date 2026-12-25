import { buzz, isCalm } from "@/lib/motion";
import { Spring } from "@/lib/spring";

import { GIVE, OPEN, giveWay, isFarEnough } from "./gesture";
import { SNAP, getLook } from "./look";
import type { Loop } from "./loop";

/** Springs are worked out in steps no longer than this: stiff ones fly apart in long ones. */
const STEPS_PER_SECOND = 240;

const PARTS = ["bar", "card", "disc", "face", "hot", "mouth", "tray"] as const;
type Parts = Record<(typeof PARTS)[number], HTMLElement>;

/** What `SwipeCard` puts in a row, by `data-part`. */
const partsOf = (element: HTMLElement) => {
  const found = new Map<string | undefined, HTMLElement>();
  for (const part of element.querySelectorAll<HTMLElement>("[data-part]")) {
    found.set(part.dataset.part, part);
  }
  const part = (name: (typeof PARTS)[number]) => {
    const it = found.get(name);
    if (!it) {
      throw new Error(`A row without its ${name}`);
    }
    return it;
  };
  return {
    bar: part("bar"),
    card: part("card"),
    disc: part("disc"),
    face: part("face"),
    hot: part("hot"),
    mouth: part("mouth"),
    tray: part("tray"),
  } satisfies Parts;
};

/** Pushed to the right, a card gives by this share of itself for every pixel. */
const SQUASH = 1 / 400;

const share = (value: number) => Math.min(1, Math.max(0, value));

const advance = (spring: Spring, seconds: number) => {
  const steps = Math.max(1, Math.ceil(seconds * STEPS_PER_SECOND));
  for (let index = 0; index < steps; index += 1) {
    spring.step(seconds / steps);
  }
  if (!spring.moves()) {
    spring.jump(spring.target);
  }
};

/** Where a card is. At rest it has no transform, and so no layer of its own. */
const placeOf = (gap: number) => {
  if (gap === 0) {
    return "";
  }
  // The row cuts off what is outside it, so to the right the card is squashed against its side.
  return gap < 0
    ? `scaleX(${1 + gap * SQUASH})`
    : `translate3d(${-gap}px, 0, 0)`;
};

/** A row as it is on the page: where its card is, and what that shows of the button behind it. */
export class SwipeRow {
  readonly element: HTMLElement;
  readonly loop: Loop;
  readonly parts: Parts;
  /** How far to the left the card is, in pixels. */
  gap = 0;
  held = false;
  /** Letting go would remove it. */
  isFar = false;
  /** How open the button's mouth is: 1 for all the way. */
  private readonly mouth: Spring;
  /** Of the card, with 1 for open. */
  private readonly place: Spring;
  private isMoving = false;

  constructor(element: HTMLElement, loop: Loop, gap = 0, mouth = 0) {
    const look = getLook();
    this.element = element;
    this.loop = loop;
    this.parts = partsOf(element);
    this.gap = gap;
    this.mouth = new Spring(mouth, look.mouth.stiffness, look.mouth.damping);
    this.place = new Spring(
      gap / OPEN,
      look.place.stiffness,
      look.place.damping
    );
  }

  get mouthOpen() {
    return this.mouth.value;
  }

  /** Puts the card and the mouth there at once. */
  rest(gap: number, mouth: number) {
    this.gap = gap;
    this.place.jump(gap / OPEN);
    this.mouth.jump(mouth);
    this.paint();
  }

  /** Opens the mouth all the way. */
  gape() {
    this.mouth.target = 1;
    this.play();
  }

  /** Shuts the mouth on what is in it. */
  snapShut() {
    this.mouth.target = 0;
    this.mouth.stiffness *= SNAP.stiffness;
    this.mouth.damping *= SNAP.damping;
    this.play();
  }

  /** The finger has it from here. */
  hold() {
    this.held = true;
    this.element.dataset.held = "";
    this.play();
  }

  /** Follows the finger, which has pulled it this far. */
  pull(pulled: number, width: number) {
    this.gap = Math.min(
      width,
      isCalm() ? Math.max(0, pulled) : giveWay(pulled)
    );
    const isFar = isFarEnough(this.gap, width, this.isFar);
    if (isFar && !this.isFar) {
      buzz(8);
    }
    this.isFar = isFar;
    this.mouth.target = isFar ? 1 : 0;
  }

  letGo() {
    this.held = false;
    delete this.element.dataset.held;
    this.place.jump(this.gap / OPEN);
  }

  /** Sends the card there from where it is, already as fast as `speed`, in pixels a second. */
  goTo(gap: number, speed = 0) {
    const { mouth, place } = getLook();
    Object.assign(this.place, place);
    Object.assign(this.mouth, mouth);
    this.isFar = false;
    this.mouth.target = 0;
    this.place.target = gap / OPEN;
    this.place.velocity = speed / OPEN;
    if (isCalm()) {
      this.place.jump(this.place.target);
      this.mouth.jump(0);
    }
    this.play();
  }

  play() {
    if (!this.isMoving) {
      this.isMoving = true;
      this.loop.play((seconds) => this.step(seconds));
    }
  }

  private step(seconds: number) {
    if (!this.held) {
      advance(this.place, seconds);
      this.gap = Math.max(-GIVE, this.place.value * OPEN);
    }
    advance(this.mouth, seconds);
    this.paint();
    this.isMoving = this.held || this.place.moves() || this.mouth.moves();
    return this.isMoving;
  }

  /** Transforms and opacity only: nothing is laid out while it moves. */
  paint() {
    const { bar, card, disc, hot, mouth, tray } = this.parts;
    const gap = Math.max(0, this.gap);
    const open = this.mouth.value;
    const shown = share(gap / OPEN);
    const parted = share(open / 0.2);
    card.style.transform = placeOf(this.gap);
    tray.style.opacity = String(share(gap / 20));
    hot.style.opacity = String(share(open));
    // In the middle of what the card has left free, and never wider than that.
    disc.style.transform = `translate3d(${(OPEN - gap) / 2}px, 0, 0) scale(${shown ** 0.8 * (1 + getLook().swell * open)})`;
    disc.style.opacity = String(share((gap - 6) / 30));
    // The line on it parts like lips.
    bar.style.opacity = String(1 - parted);
    mouth.style.opacity = String(parted);
    mouth.style.transform = `scale(${1 - 0.08 * open}, ${Math.max(0.28, open)})`;
  }
}
