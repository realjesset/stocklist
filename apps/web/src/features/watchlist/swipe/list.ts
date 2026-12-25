import { flushSync } from "react-dom";

import { buzz, isCalm } from "@/lib/motion";

import { OPEN, SLOP, claim, isOnEdge, outcomeOf } from "./gesture";
import { TIMES } from "./look";
import { createLoop } from "./loop";
import { isSeen, moveFrom, placesOf } from "./places";
import { giveBack, swallow } from "./pour";
import { SwipeRow } from "./row";

/*
 * The finger on a list of rows. It listens for all of them at once, and knows a row only once it
 * is touched: a long list is no slower to swipe than a short one. Only when a row goes or comes
 * back are all of them measured. React has what is in the rows. This only moves it, and says when
 * one is to go.
 */

/** A finger that has been still for this long before it lets go did not throw anything. */
const STILL_MS = 80;
/** The way out of the button, in pixels a second: it closes with a swing. */
const OUT = -700;
/** Each row that comes back does so this long after the one before. */
const LAG_MS = 60;
/** How long the hint keeps a card from closing. */
const HINT_MS = 420;

interface Press {
  /** When and where it was last, and how fast. */
  at: number;
  id: number;
  isDrag: boolean;
  /** How far the card was pulled when the finger took it, and where the finger was. */
  pulled: number;
  row: SwipeRow;
  speed: number;
  startX: number;
  startY: number;
  width: number;
  x: number;
}

const partIn = (target: EventTarget | null, part: string) =>
  target instanceof Element
    ? target.closest<HTMLElement>(`[data-part="${part}"]`)
    : null;

const buttonOf = (row: Element | null | undefined) =>
  row?.querySelector<HTMLElement>('[data-part="card"] button');

/** Whether the button that removes the row has the focus. */
const isOnButton = ({ element }: SwipeRow) =>
  element.contains(partIn(document.activeElement, "remove"));

export const createSwipeList = ({
  area,
  list,
  onEmptied,
  onRemove,
}: {
  /** Around the list, and what it is placed in. A row that leaves ends its show here. */
  area: HTMLElement;
  list: HTMLElement;
  /** The focus was on the last row. */
  onEmptied: () => void;
  /** Takes the symbol off the list. */
  onRemove: (symbol: string) => void;
}) => {
  const controller = new AbortController();
  const loop = createLoop();
  const known = new WeakMap<Element, SwipeRow>();
  /** On their way out, and still on the list. */
  const leaving = new Map<SwipeRow, string>();
  /** On their way back in. */
  const coming = new Set<SwipeRow>();
  let open: SwipeRow | undefined;
  let press: Press | undefined;
  /** The click that ends this press is not meant for what is under it. */
  let isSpent = false;

  /** The row as it is known here. One that was never near the window has nothing in it yet. */
  const know = (element: HTMLElement) => {
    const row = known.get(element) ?? new SwipeRow(element, loop);
    known.set(element, row);
    return row;
  };
  const rowOf = (target: EventTarget | null) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-row]")
        : null;
    return element && list.contains(element) && buttonOf(element)
      ? know(element)
      : undefined;
  };
  const isBusy = (row: SwipeRow) => leaving.has(row) || coming.has(row);

  const close = (row: SwipeRow, speed = 0) => {
    if (open === row) {
      open = undefined;
    }
    delete row.element.dataset.open;
    if (isOnButton(row)) {
      // It is about to go out of sight, and would still remove the stock.
      buttonOf(row.element)?.focus({ preventScroll: true });
    }
    row.goTo(0, speed);
  };
  const openUp = (row: SwipeRow, speed = 0) => {
    if (open && open !== row) {
      close(open);
    }
    open = row;
    row.element.dataset.open = "";
    row.goTo(OPEN, speed);
  };

  /** Changes what is on the list, and moves the other rows to their new places. */
  const change = (commit: () => void) => {
    if (isCalm()) {
      flushSync(commit);
      return;
    }
    const before = placesOf(list);
    flushSync(commit);
    moveFrom(list, before);
  };

  const isStaying = (element: Element) => {
    const row = known.get(element);
    return !row || !leaving.has(row);
  };
  /** Who gets the focus of a row that leaves. */
  const nextTo = ({ element }: SwipeRow) => {
    const rows = [...list.children];
    const at = rows.indexOf(element);
    return (
      rows.slice(at + 1).find(isStaying) ??
      rows.slice(0, at).findLast(isStaying)
    );
  };

  const remove = (row: SwipeRow) => {
    const { element } = row;
    const symbol = element.dataset.row;
    if (symbol === undefined || isBusy(row)) {
      return;
    }
    leaving.set(row, symbol);
    buzz(12);
    if (open === row) {
      open = undefined;
    }
    if (element.contains(document.activeElement)) {
      const next = buttonOf(nextTo(row));
      if (next) {
        next.focus({ preventScroll: true });
      } else {
        onEmptied();
      }
    }
    const commit = () => {
      // Not if the page has gone in the meantime, and has done it itself.
      if (leaving.delete(row)) {
        change(() => {
          onRemove(symbol);
        });
      }
    };

    if (isCalm()) {
      element
        .animate({ opacity: 0 }, { duration: TIMES.fade, fill: "forwards" })
        .addEventListener("finish", commit);
      return;
    }
    const send = () => {
      swallow(row, area, {
        onGone: commit,
        onGulp: () => {
          // After the last, another page comes in place of the list: that one is seen off first.
          if (list.childElementCount > 1) {
            commit();
          }
        },
      });
    };
    if (row.gap >= OPEN / 2) {
      send();
      return;
    }
    // Pressed with a screen reader, it is still closed, and has no button to go into.
    row.goTo(OPEN);
    loop.play(() => {
      const isThere = row.gap >= OPEN - 6;
      if (isThere) {
        send();
      }
      return !isThere;
    });
  };

  /** Puts stocks back with `commit`, and plays their cards out of their buttons. */
  const restore = (symbols: readonly string[], commit: () => void) => {
    // The button that was pressed goes away, and its focus with it.
    const needsFocus = !list.contains(document.activeElement);
    change(commit);
    const back = symbols.flatMap(
      (symbol) =>
        rowOf(list.querySelector(`[data-row="${CSS.escape(symbol)}"]`)) ?? []
    );
    if (needsFocus) {
      buttonOf(back[0]?.element)?.focus({ preventScroll: true });
    }
    const seen = back.filter(({ element }) =>
      isSeen(element.getBoundingClientRect())
    );
    for (const [index, row] of seen.entries()) {
      if (isCalm()) {
        // Up to what it is by itself: a row is dimmed while another range loads.
        row.element.animate({ opacity: 0, offset: 0 }, TIMES.fade);
        continue;
      }
      coming.add(row);
      giveBack(row, index * LAG_MS, () => {
        coming.delete(row);
        close(row, OUT);
      });
    }
  };

  const take = (held: Press, { clientX, pointerId }: PointerEvent) => {
    const { row } = held;
    // Not before: with the pointer captured, a tap would not get to the card's button.
    row.element.setPointerCapture(pointerId);
    held.isDrag = true;
    held.pulled = row.gap;
    // It goes from where it stopped being a tap: a quick finger can be far past that by now.
    held.startX += Math.sign(clientX - held.startX) * SLOP;
    held.width = row.element.offsetWidth;
    isSpent = true;
    if (open && open !== row) {
      close(open);
    }
    row.hold();
  };

  const onDown = (event: PointerEvent) => {
    // A second finger, or another button, changes nothing about the first.
    if (!event.isPrimary || event.button !== 0 || press?.isDrag === true) {
      return;
    }
    isSpent = false;
    const row = rowOf(event.target);
    if (open && open !== row && !open.held) {
      close(open);
      isSpent = true;
    }
    if (
      !row ||
      isBusy(row) ||
      (event.pointerType === "touch" &&
        isOnEdge(event.clientX, window.innerWidth))
    ) {
      return;
    }
    press = {
      at: event.timeStamp,
      id: event.pointerId,
      isDrag: false,
      pulled: 0,
      row,
      speed: 0,
      startX: event.clientX,
      startY: event.clientY,
      width: 0,
      x: event.clientX,
    };
  };

  const onEnd = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) {
      return;
    }
    const { at, isDrag, row, speed: last, width } = press;
    press = undefined;
    if (!isDrag) {
      return;
    }
    row.letGo();
    if (!row.element.isConnected) {
      // Another tab has taken it off.
      return;
    }
    const isUp = event.type === "pointerup";
    const speed = isUp && event.timeStamp - at < STILL_MS ? last : 0;
    const { gap } = row;
    // One that the browser took away removes nothing.
    const isFar = isUp && row.isFar;
    const outcome = outcomeOf({ gap, isFar, speed, width });
    if (outcome === "remove") {
      remove(row);
    } else if (outcome === "open") {
      openUp(row, speed * 1000);
    } else {
      close(row, speed * 1000);
    }
  };

  const onMove = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) {
      return;
    }
    if (event.pointerType === "mouse" && event.buttons === 0) {
      // Its button came up where nothing told of it. As a move, this removes nothing.
      onEnd(event);
      return;
    }
    const held = press;
    const { row } = held;
    const passed = Math.max(1, event.timeStamp - held.at);
    held.speed = (held.speed + (held.x - event.clientX) / passed) / 2;
    held.at = event.timeStamp;
    held.x = event.clientX;
    if (!held.isDrag) {
      const right = event.clientX - held.startX;
      const down = event.clientY - held.startY;
      const whose = claim(right, down, row.gap < 1);
      if (whose === "page" || isBusy(row) || !row.element.isConnected) {
        press = undefined;
        // A mouse that was pulled sideways did not click what it is let go over.
        isSpent = Math.abs(right) > Math.abs(down);
      }
      if (whose !== "card" || !press) {
        return;
      }
      take(held, event);
    }
    row.pull(held.pulled + held.startX - event.clientX, held.width);
  };

  const onClick = (event: MouseEvent) => {
    const row = rowOf(event.target);
    // One that is made with a key or a screen reader has no press before it.
    const isUnmeant = isSpent && event.detail > 0;
    isSpent = false;
    if (!row) {
      return;
    }
    const isRemove = partIn(event.target, "remove") !== null;
    if (isUnmeant || isBusy(row) || isRemove || row.gap > 4) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (isUnmeant || isBusy(row)) {
      return;
    }
    if (isRemove) {
      remove(row);
    } else if (row.gap > 4) {
      close(row);
    }
  };

  const { signal } = controller;
  // Ahead of the page's own handlers, and for presses beside the list too: they close it.
  const early = { capture: true, signal };
  document.addEventListener("pointerdown", onDown, early);
  document.addEventListener("click", onClick, early);
  document.addEventListener("pointermove", onMove, { passive: true, signal });
  document.addEventListener("pointerup", onEnd, { signal });
  document.addEventListener("pointercancel", onEnd, { signal });
  list.addEventListener(
    "lostpointercapture",
    (event) => {
      // Not what bubbles up from a part of the row: a finger is captured by what it touched,
      // until the drag takes it over.
      if (event.target === press?.row.element) {
        onEnd(event);
      }
    },
    { signal }
  );
  window.addEventListener(
    "scroll",
    () => {
      // Going to its button with the keyboard can scroll the page to it.
      if (open && !open.held && !isOnButton(open)) {
        close(open);
      }
    },
    { passive: true, signal }
  );
  document.addEventListener(
    "keydown",
    ({ key }) => {
      if (key === "Escape" && open && !open.held) {
        close(open);
      }
    },
    { signal }
  );
  // With the keyboard, the button is there for as long as it has the focus.
  list.addEventListener(
    "focusin",
    ({ target }) => {
      const row = rowOf(target);
      if (
        row &&
        !isBusy(row) &&
        partIn(target, "remove")?.matches(":focus-visible") === true
      ) {
        openUp(row);
      }
    },
    { signal }
  );
  list.addEventListener(
    "focusout",
    ({ target }) => {
      const row = rowOf(target);
      if (row && row === open && !row.held && partIn(target, "remove")) {
        close(row);
      }
    },
    { signal }
  );

  return {
    destroy: () => {
      controller.abort();
      loop.stop();
      if (press?.isDrag === true) {
        press.row.letGo();
      }
      const symbols = [...leaving.values()];
      leaving.clear();
      for (const symbol of symbols) {
        onRemove(symbol);
      }
    },
    /** Gives a glimpse of what is behind the first card. Returns whether anyone could see it. */
    hint: () => {
      const row = rowOf(list.querySelector("[data-row] [data-part]"));
      if (
        !row ||
        row.gap !== 0 ||
        isBusy(row) ||
        isCalm() ||
        !isSeen(row.element.getBoundingClientRect()) ||
        // Under the drawer of an open stock.
        list.closest('[aria-hidden="true"], [inert]') !== null
      ) {
        return false;
      }
      row.goTo(OPEN / 3);
      window.setTimeout(() => {
        if (!row.held && row !== open && !isBusy(row)) {
          close(row);
        }
      }, HINT_MS);
      return true;
    },
    restore,
  };
};

export type SwipeList = ReturnType<typeof createSwipeList>;
