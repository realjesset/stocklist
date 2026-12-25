import { cn } from "cn";
import { memo } from "react";
import type { KeyboardEvent } from "react";

import { StockLogo } from "@/components/stock-logo";
import { vars } from "@/features/getting-started/orbit/looks";
import type { Move } from "@/lib/stocks/figures";

import type { Holdings } from "../holdings";
import { sizeOf } from "./float";

const ARROWS: Record<Move["dir"], string> = { down: "▼", flat: "", up: "▲" };
/** After this many, the rest set off together. */
const LAST_WAIT = 20;

/** One stock on its place in the scene. Pressing it opens its chart. */
export const Buoy = memo(
  ({
    dir,
    dive,
    index,
    label,
    logo,
    observe,
    onArrow,
    onOpen,
    open,
    reachable,
    stale,
    symbol,
    text,
    x,
    y,
  }: {
    dir: Move["dir"];
    /** How far below or above it the water is. */
    dive: number;
    index: number;
    /** Read out in place of what is drawn. */
    label: string;
    /** The width of its logo in rem, or 0 for none. */
    logo: number;
    observe: Holdings["observe"];
    /** An arrow key: to the next one up or down. */
    onArrow: (symbol: string, way: -1 | 1) => void;
    onOpen: (symbol: string) => void;
    open: boolean;
    /**
     * With the Tab key. Below 64rem, none is while a chart lies over the scene: which of them
     * are behind it changes as the page scrolls.
     */
    reachable: boolean;
    /** It still shows the range from before. */
    stale: boolean;
    symbol: string;
    /** Its change, as short as it can be. */
    text: string;
    x: number;
    y: number;
  }) => {
    const { height, width } = sizeOf(logo);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        onArrow(symbol, event.key === "ArrowUp" ? -1 : 1);
      }
    };

    return (
      <li
        ref={observe}
        data-row={symbol}
        style={vars({
          "--dive": `${dive}px`,
          "--wait": `${Math.min(index, LAST_WAIT) * 18}ms`,
          "--x": `${x}px`,
          "--y": `${y}px`,
          height: `${height}rem`,
          width: `${width}rem`,
        })}
        className="tide-place absolute top-0 left-0"
      >
        {/* Another one for each side: it goes off as the stock gets through the water. */}
        <span
          key={dive < 0 ? "under" : "over"}
          aria-hidden="true"
          className="tide-splash pointer-events-none absolute inset-0 m-auto size-16 rounded-full"
        />
        <button
          type="button"
          aria-label={label}
          aria-expanded={open}
          tabIndex={reachable ? undefined : -1}
          onClick={() => {
            onOpen(symbol);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "tide-buoy relative flex size-full flex-col items-center outline-hidden",
            stale && "opacity-60"
          )}
        >
          {logo > 0 && (
            <span
              style={{ height: `${logo}rem`, width: `${logo}rem` }}
              className="tide-logo grid shrink-0 rounded-full"
            >
              <StockLogo symbol={symbol} className="size-full rounded-full" />
            </span>
          )}
          <span
            aria-hidden="true"
            className={cn(
              "tide-label flex h-11 w-16 shrink-0 flex-col items-center justify-center rounded-[0.875rem] leading-tight",
              logo > 0 && "-mt-3.5"
            )}
          >
            <span className="font-heading text-sm leading-none font-extrabold tracking-tight">
              {symbol}
            </span>
            <span
              data-dir={dir}
              className="tide-move mt-0.5 text-xs font-bold whitespace-nowrap tabular-nums"
            >
              {ARROWS[dir] && (
                <span className="mr-0.5 text-[0.5rem]">{ARROWS[dir]}</span>
              )}
              {text}
            </span>
          </span>
        </button>
      </li>
    );
  }
);
Buoy.displayName = "Buoy";
