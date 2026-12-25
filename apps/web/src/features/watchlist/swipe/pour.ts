import { gapAt, heightAt, squeezeAt, taper } from "./funnel";
import type { Funnel } from "./funnel";
import { OPEN } from "./gesture";
import { getLook, getStrips } from "./look";
import type { Loop } from "./loop";
import { SwipeRow } from "./row";

/*
 * The card goes into the button, or comes back out of it. A copy of the row does that in its
 * place, a stage: React has the row itself, and takes it off the page before the button is done.
 */

/** How far on its way the card is when the button swallows, and the rows set off. */
const GULP_AT = 0.82;
/** What a single strip is squeezed to: less than the button is high. */
const SQUEEZED = 30;

/** Puts the stage over a row, which cannot be seen for as long as it has one. */
const raiseStage = (row: SwipeRow, gap: number, mouth: number) => {
  const element = document.createElement("div");
  element.className = "unwatch-stage";
  element.inert = true;
  element.ariaHidden = "true";
  element.append(
    ...[...row.element.children].map((part) => part.cloneNode(true))
  );
  for (const image of element.querySelectorAll("img")) {
    // It is there already. Lazily, a copy would come without it at first.
    image.loading = "eager";
    image.decoding = "sync";
  }
  const stage = new SwipeRow(element, row.loop, gap, mouth);
  stage.paint();
  row.element.append(element);
  row.element.dataset.staged = "";
  return stage;
};

/** Cuts the stage's card into strips side by side. Returns what draws them. */
const cutCard = (stage: SwipeRow, width: number, height: number) => {
  const { neck, reach } = getLook();
  const count = getStrips();
  const each = width / count;
  const funnel: Funnel = {
    gap: stage.gap,
    height,
    mouth: width - Math.max(stage.gap, OPEN) / 2,
    neck,
    reach,
  };
  const box = document.createElement("div");
  box.className = "unwatch-strips";
  box.style.clipPath = `inset(0 ${width - funnel.mouth}px 0 0)`;
  const { card } = stage.parts;
  const strips = Array.from({ length: count }, (_, index) => {
    const strip = document.createElement("div");
    strip.className = "unwatch-strip";
    // A pixel over the next one, or the background would show between them.
    strip.style.width = `${each + 1}px`;
    const copy = card.cloneNode(true);
    if (copy instanceof HTMLElement) {
      copy.style.transform = `translateX(${-index * each}px)`;
      copy.style.width = `${width}px`;
    }
    strip.append(copy);
    box.append(strip);
    return strip;
  });
  card.replaceWith(box);

  return {
    draw: (progress: number) => {
      const gap = gapAt(funnel, progress);
      const highAt = (x: number) =>
        count === 1
          ? squeezeAt(height, SQUEEZED, progress)
          : heightAt(funnel, progress, x);
      for (const [index, { style }] of strips.entries()) {
        const left = index * each - gap;
        const right = left + each + 1;
        const isSeen = left < funnel.mouth && right > 0;
        style.visibility = isSeen ? "" : "hidden";
        if (isSeen) {
          style.transform = taper(
            left,
            each + 1,
            height,
            highAt(left),
            highAt(right)
          );
        }
      }
    },
  };
};

/** Runs the card all the way in. `onGulp` is called when the last of it is about to go. */
const pourIn = (
  loop: Loop,
  draw: (progress: number) => void,
  onGulp: () => void
) => {
  const { pour } = getLook();
  let progress = 0;
  draw(0);
  loop.play((seconds) => {
    const before = progress;
    progress = Math.min(1, progress + (seconds * 1000) / pour);
    draw(progress);
    if (before < GULP_AT && progress >= GULP_AT) {
      onGulp();
    }
    return progress < 1;
  });
};

const pourOut = (
  loop: Loop,
  draw: (progress: number) => void,
  onOut: () => void
) => {
  const { pour } = getLook();
  let left = 1;
  loop.play((seconds) => {
    left = Math.max(0, left - (seconds * 1000) / pour);
    draw(left);
    if (left === 0) {
      onOut();
    }
    return left > 0;
  });
};

/**
 * Has the button swallow the card. `onGulp` is where the row leaves the page. The stage stays
 * behind in `area`, under the rows that close up over it, until the button is gone too.
 */
export const swallow = (
  row: SwipeRow,
  area: HTMLElement,
  { onGone, onGulp }: { onGone: () => void; onGulp: () => void }
) => {
  const { offsetHeight, offsetWidth } = row.element;
  const stage = raiseStage(row, row.gap, row.mouth.value);
  const { element, mouth, parts } = stage;
  const strips = cutCard(stage, offsetWidth, offsetHeight);
  mouth.target = 1;
  stage.play();

  pourIn(row.loop, strips.draw, () => {
    // By where it is seen: the row can still be on its way to its place.
    const from = area.getBoundingClientRect();
    const { height, left, top, width } = row.element.getBoundingClientRect();
    Object.assign(element.style, {
      height: `${height}px`,
      left: `${left - from.left}px`,
      top: `${top - from.top}px`,
      width: `${width}px`,
    });
    area.prepend(element);
    onGulp();
    mouth.target = 0;
    mouth.stiffness *= 3;
    mouth.damping *= 2;
    stage.play();
    parts.tray.animate({ opacity: 0 }, { duration: 160, fill: "forwards" });
    const { frames, ms } = getLook().gulp;
    // It takes longer than what is left of the card.
    parts.face
      .animate(frames, { duration: ms, easing: "ease-out", fill: "forwards" })
      .addEventListener("finish", () => {
        element.remove();
        onGone();
      });
  });
};

/** Has the button come up after `delay` ms and give the card back. It is open from there. */
export const giveBack = (row: SwipeRow, delay: number, onBack: () => void) => {
  const { offsetHeight, offsetWidth } = row.element;
  row.gap = OPEN;
  const stage = raiseStage(row, OPEN, 1);
  const { element, parts } = stage;
  const strips = cutCard(stage, offsetWidth, offsetHeight);
  strips.draw(1);
  parts.tray.animate(
    { opacity: [0, 1] },
    { delay, duration: 120, fill: "backwards" }
  );
  parts.face
    .animate(
      { transform: ["scale(0)", "scale(1)"] },
      {
        delay,
        duration: 160,
        easing: "cubic-bezier(0.3, 1.45, 0.5, 1)",
        fill: "backwards",
      }
    )
    .addEventListener("finish", () => {
      pourOut(row.loop, strips.draw, () => {
        row.letGo();
        row.mouth.jump(1);
        row.paint();
        delete row.element.dataset.staged;
        element.remove();
        onBack();
      });
    });
};
