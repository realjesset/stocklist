import { useState } from "react";

import { forgetLater, holdRemoved, useRemoved } from "./removed";

/** Says what was removed, for as long as it can be taken back. It is over the navigation. */
export const UndoBar = ({ onUndo }: { onUndo: () => void }) => {
  const removed = useRemoved();
  const isOn = removed.length > 0;
  // On its way out, it still says what it did.
  const [shown, setShown] = useState(removed);
  if (isOn && shown !== removed) {
    setShown(removed);
  }
  const [first] = shown;

  return (
    <div
      inert={!isOn}
      data-on={isOn ? "" : undefined}
      onPointerEnter={holdRemoved}
      onPointerLeave={isOn ? forgetLater : undefined}
      onFocus={holdRemoved}
      onBlur={isOn ? forgetLater : undefined}
      className="undo-bar fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center rounded-full bg-foreground p-1 pl-4 text-background shadow-lg"
    >
      <output className="truncate">
        {isOn || first
          ? `${shown.length === 1 ? first?.name : shown.length} removed`
          : ""}
      </output>
      <button
        type="button"
        onClick={onUndo}
        className="h-11 shrink-0 rounded-full px-4 font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-background/50 focus-visible:ring-inset active:bg-background/15"
      >
        Undo
      </button>
    </div>
  );
};
