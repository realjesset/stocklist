import { Autocomplete } from "@base-ui/react/autocomplete";
import { Add01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { memo, useState } from "react";

import { StockLogo } from "@/components/stock-logo";
import { vars } from "@/features/getting-started/orbit/looks";
import type { Stock } from "@/lib/api/queries";

/** After this many, the rest come up together. */
const LAST_WAIT = 8;
/** More than a tall window shows. The rest are there without coming up: nobody would see it. */
const ENTERING = 16;

/**
 * One stock that was found, on a tag like those of the watchlist. As in the classic search, the
 * button that adds it lies over the option and is for pointers only: others have the key for it.
 */
export const Catch = memo(
  ({
    index,
    isBest,
    isOn,
    noRoom,
    onChoose,
    onToggle,
    stock,
  }: {
    index: number;
    /** The one that fits best is larger. */
    isBest: boolean;
    isOn: boolean;
    noRoom: boolean;
    onChoose: (stock: Stock) => void;
    onToggle: (stock: Stock) => void;
    stock: Stock;
  }) => {
    // Only as it is first drawn: one that moves up the list later is there already.
    const [shown, setShown] = useState(() => ({
      enters: index < ENTERING,
      isOn,
      marks: index < ENTERING,
    }));
    if (shown.isOn !== isOn) {
      setShown({ ...shown, isOn, marks: true });
    }

    return (
      <div
        role="presentation"
        style={vars({ "--wait": `${Math.min(index, LAST_WAIT) * 28}ms` })}
        className={cn("relative", shown.enters && "dive-catch")}
      >
        <Autocomplete.Item
          value={stock}
          onClick={() => {
            onChoose(stock);
          }}
          className={cn(
            "dive-card dive-tag flex cursor-pointer scroll-mt-(--clear-top) scroll-mb-(--clear-bottom) items-center gap-3.5 rounded-full outline-hidden",
            isBest ? "h-24 pr-19 pl-2.5" : "h-16 pr-16 pl-1.5"
          )}
        >
          <StockLogo
            symbol={stock.symbol}
            className={cn(
              "dive-logo rounded-full",
              isBest ? "size-19" : "size-13"
            )}
          />
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block font-heading leading-tight font-extrabold tracking-tight",
                isBest ? "text-3xl" : "text-lg"
              )}
            >
              {stock.symbol}
            </span>
            <span className="block truncate text-sm text-muted-foreground">
              {stock.name}
            </span>
          </span>
          {isOn && <span className="sr-only">On your watchlist</span>}
        </Autocomplete.Item>
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          disabled={noRoom && !isOn}
          title={isOn ? "Take it off your watchlist" : "Add to watchlist"}
          // The text field keeps the focus, and a phone its keyboard.
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            onToggle(stock);
          }}
          className={cn(
            "group absolute inset-y-0 right-0 grid place-items-center disabled:opacity-40",
            isBest ? "w-20" : "w-16"
          )}
        >
          <span
            data-on={isOn ? "" : undefined}
            className={cn(
              "dive-knob grid place-items-center rounded-full",
              isBest ? "size-13" : "size-10"
            )}
          >
            <HugeiconsIcon
              key={String(isOn)}
              icon={isOn ? Tick02Icon : Add01Icon}
              strokeWidth={3}
              className={cn(
                shown.marks && "dive-mark",
                isBest ? "size-7" : "size-5"
              )}
            />
          </span>
        </button>
      </div>
    );
  }
);
Catch.displayName = "Catch";
