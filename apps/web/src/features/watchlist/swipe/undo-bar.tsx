import { useEffect, useEffectEvent, useRef, useState } from "react";

import { forgetLater, holdRemoved, sayRemoved, useRemoved } from "./removed";

/** For screen readers, which only read out what changes in a place that was there before. */
export const RemovedStatus = () => (
  <output className="sr-only">{sayRemoved(useRemoved())}</output>
);

/** Whether the key goes into text, which has an undo of its own. */
const isTyped = ({ target }: KeyboardEvent) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

/**
 * Says what was removed, for as long as it can be taken back. It is over the navigation, after
 * a list that can be long: the keyboard has a shortcut for it.
 */
export const UndoBar = ({ onUndo }: { onUndo: () => void }) => {
  const removed = useRemoved();
  const isOn = removed.length > 0;
  // On its way out, it still says what it did.
  const [shown, setShown] = useState(removed);
  if (isOn && shown !== removed) {
    setShown(removed);
  }

  const barRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // Under an open stock, nobody would see what comes back.
    const covered =
      barRef.current?.closest('[aria-hidden="true"], [inert]') ?? null;
    if (
      event.key.toLowerCase() === "z" &&
      (event.metaKey || event.ctrlKey) &&
      !event.shiftKey &&
      !event.defaultPrevented &&
      !isTyped(event) &&
      covered === null
    ) {
      event.preventDefault();
      onUndo();
    }
  });
  useEffect(() => {
    const controller = new AbortController();
    if (isOn) {
      window.addEventListener(
        "keydown",
        (event) => {
          onKeyDown(event);
        },
        { signal: controller.signal }
      );
    }
    return () => {
      controller.abort();
    };
  }, [isOn]);

  return (
    <div
      ref={barRef}
      inert={!isOn}
      data-on={isOn ? "" : undefined}
      onPointerEnter={holdRemoved}
      onPointerLeave={isOn ? forgetLater : undefined}
      onFocus={holdRemoved}
      onBlur={isOn ? forgetLater : undefined}
      className="undo-bar fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center rounded-full bg-foreground p-1 pl-4 text-background shadow-lg"
    >
      <p className="truncate">{sayRemoved(shown)}</p>
      <button
        type="button"
        aria-keyshortcuts="Meta+Z Control+Z"
        onClick={onUndo}
        className="h-11 shrink-0 rounded-full px-4 font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-background/50 focus-visible:ring-inset active:bg-background/15"
      >
        Undo
      </button>
    </div>
  );
};
