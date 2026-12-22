import {
  ArrowLeft01Icon,
  ArrowReloadHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useReducer, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { OnboardingProps } from "../contract";
import { EMPTY_BOARD, boardReducer, countStocks, hasOthers } from "./board";
import type { Board } from "./board";
import { Categories } from "./categories";
import { hop, prefersStill } from "./hop";
import { StockPlace } from "./stock-place";

import "./opus.css";

/** How long the finish shows the watchlist alone before it leaves. */
const FINISH_MS = 420;

/** How many places the note on an untouched board takes up. */
const BLANK_SPAN = 4;

/** The board as it was left, so that going back to the get-started page loses nothing. */
const draft: { board: Board } = { board: EMPTY_BOARD };

/** Without the marks of past changes, which would play again when the page comes back. */
const restore = (board: Board): Board => ({
  ...board,
  news: "",
  places: board.places.map((place) => ({ ...place, filling: 0 })),
});

const hintFor = ({ chosen, kept }: Board) => {
  if (kept.length > 0) {
    return "Kept stocks stay put";
  }
  return chosen.length > 0 ? "Tap a stock to keep it" : "";
};

const Watchlist = ({
  kept,
  spotRef,
}: {
  kept: readonly string[];
  spotRef: React.Ref<HTMLDivElement>;
}) => (
  <div
    ref={spotRef}
    className="flex h-6 min-w-0 flex-1 items-center gap-3 lg:h-auto lg:text-lg"
  >
    {kept.length === 0 ? (
      <p className="truncate text-muted-foreground dither:text-sm">
        Skip, and the list starts empty
      </p>
    ) : (
      <>
        <h2 className="shrink-0 text-muted-foreground dither:text-sm">
          Watchlist
        </h2>
        {/* The latest first, so that it is in view however long the list is. */}
        <ul className="flex h-6 min-w-0 flex-wrap gap-x-3 overflow-hidden font-heading leading-6 font-semibold whitespace-nowrap dither:font-normal">
          {kept.map((symbol) => (
            <li key={symbol}>{symbol}</li>
          ))}
        </ul>
      </>
    )}
  </div>
);

/**
 * One board of stocks beside the categories. Touching a category fills the board from it;
 * a stock that is kept holds its place while everything around it changes.
 */
const OpusOnboarding = ({ onBack, onDone }: OnboardingProps) => {
  const [board, dispatch] = useReducer(boardReducer, draft.board, restore);
  const [isFinishing, setIsFinishing] = useState(false);
  const watchlistRef = useRef<HTMLDivElement>(null);
  const { chosen, filling, kept, places } = board;
  const isBlank = chosen.length === 0 && kept.length === 0;

  useEffect(() => {
    draft.board = board;
  }, [board]);

  useEffect(() => {
    const wait = kept.length === 0 || prefersStill() ? 0 : FINISH_MS;
    const timer = isFinishing
      ? setTimeout(() => {
          draft.board = EMPTY_BOARD;
          onDone([...kept]);
        }, wait)
      : undefined;
    return () => {
      clearTimeout(timer);
    };
  }, [isFinishing, kept, onDone]);

  const keep = (symbol: string, from: HTMLElement) => {
    if (!kept.includes(symbol) && watchlistRef.current) {
      hop(symbol, from, watchlistRef.current);
    }
    dispatch({ symbol, type: "keep" });
  };

  const changed = places.filter((place) => place.filling === filling);

  return (
    <main
      data-finishing={isFinishing ? "" : undefined}
      inert={isFinishing}
      className="opus-onb mx-auto flex min-h-(--screen) max-w-[104rem] flex-col px-4 lg:px-12"
    >
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-12 lg:pt-6 lg:pb-6 xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-x-16">
        <div className="contents lg:sticky lg:top-6 lg:block lg:self-start">
          <div className="flex items-center gap-1 pt-2 lg:flex-col lg:items-start lg:gap-3 lg:pt-0 lg:pb-5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Back"
              onClick={onBack}
              className="-ml-3 size-11"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
            </Button>
            <h1 className="font-heading text-2xl leading-none font-semibold tracking-tight text-balance lg:text-5xl dither:text-xl dither:font-normal dither:tracking-normal dither:lg:text-4xl">
              Pick what you like
            </h1>
          </div>
          <Categories
            chosen={chosen}
            onToggle={(id) => {
              dispatch({ id, type: "category" });
            }}
          />
        </div>

        <section
          aria-label="Stocks"
          className="flex flex-1 flex-col pb-3 lg:pb-0"
        >
          <div className="flex h-11 items-center justify-between gap-3">
            <p className="whitespace-nowrap text-muted-foreground lg:text-lg dither:text-xs dither:min-[22.5rem]:text-sm">
              {hintFor(board)}
            </p>
            {hasOthers(board) ? (
              <Button
                variant="ghost"
                onClick={() => {
                  dispatch({ type: "others" });
                }}
                className="-mr-3 h-11 px-3 dither:text-sm max-[22.5rem]:[&_svg]:hidden"
              >
                <HugeiconsIcon
                  icon={ArrowReloadHorizontalIcon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Show others
              </Button>
            ) : null}
          </div>
          <ul className="relative grid flex-1 auto-rows-fr grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-4 dither:gap-0.5 dither:border-2">
            {isBlank ? (
              <li className="col-span-2 row-span-2 bg-background p-4 lg:p-6">
                <p className="max-w-[14em] text-xl leading-tight text-balance text-muted-foreground lg:text-3xl dither:text-base dither:lg:text-2xl">
                  Pick a category and its stocks land here
                </p>
              </li>
            ) : null}
            {(isBlank ? places.slice(BLANK_SPAN) : places).map((place) => (
              <StockPlace
                key={place.id}
                place={place}
                order={changed.indexOf(place)}
                isKept={
                  place.stock !== null && kept.includes(place.stock.symbol)
                }
                onKeep={keep}
              />
            ))}
          </ul>
        </section>
      </div>

      {/* The room on its right is the theme switcher's. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t bg-background px-4 pt-2 pb-4 lg:-mx-12 lg:flex-row lg:items-center lg:gap-6 lg:px-12 lg:pt-4 lg:pr-36 dither:border-t-2">
        <Watchlist kept={kept} spotRef={watchlistRef} />
        <Button
          size="lg"
          variant={kept.length === 0 ? "outline" : "default"}
          onClick={() => {
            setIsFinishing(true);
          }}
          className="mr-28 lg:mr-0 lg:min-w-60 dither:max-lg:text-base"
        >
          {kept.length === 0
            ? "Skip for now"
            : `Watch ${countStocks(kept.length)}`}
        </Button>
      </div>
      <p aria-live="polite" className="sr-only">
        {board.news}
      </p>
    </main>
  );
};

export default OpusOnboarding;
