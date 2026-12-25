import "./dive.css";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { Bar, Wave } from "@/components/waiting";
import { vars } from "@/features/getting-started/orbit/looks";
import { lastWeather } from "@/features/watchlist/tide/weather";
import type { Stock } from "@/lib/api/queries";
import { showTier } from "@/lib/effects/quality";
import { useMotionWatch } from "@/lib/effects/use-motion-watch";
import { FLOWER } from "@/lib/theme/flower";
import { useAppliedTheme } from "@/lib/theme/store";

import { Hints, More, Said, SearchInput } from "../parts";
import type { InputProps } from "../parts";
import type { Group } from "../suggestions";
import { useStockSearch } from "../use-stock-search";
import { Bubbles } from "./bubbles";
import { Catch } from "./catch";
import { Hero } from "./hero";
import { Surface } from "./surface";

const WAITING_ROWS = ["first", "second", "third", "fourth"];

/** The longest that anything here moves for: the bubbles of a letter, and what was found. */
const MOTION_MS = 1100;
/** Left out after it, as on the watchlist: what still plays is not a probe. */
const SETTLE_MS = 600;
const notHeld = () => false;

const Waiting = () =>
  WAITING_ROWS.map((row) => (
    <Wave key={row}>
      <Bar late className="mb-4 h-16 w-full rounded-full" />
    </Wave>
  ));

/**
 * The search of the orbit skin: under the water that the watchlist floats on. What is found is
 * down here, and what is put on the watchlist goes up to the others at the surface.
 */
export const Dive = ({
  children,
  close,
  inputRef,
  onOpen,
}: {
  /** Above the field. */
  children?: ReactNode;
  /** The button beside the field that closes the dialog this is in. On a page there is none. */
  close?: ReactNode;
  inputRef?: InputProps["ref"];
  onOpen: (stock: Stock) => void;
}) => {
  const inDialog = close !== undefined;
  const { mode } = useAppliedTheme();
  const weather = useMemo(() => lastWeather(mode), [mode]);
  // Before the first paint: the stylesheet goes by the tier.
  useLayoutEffect(showTier, []);
  const {
    hasMore,
    highlighted,
    isStale,
    isWaiting,
    noRoom,
    on,
    onChoose,
    onKeyDown,
    onToggle,
    results,
    root,
    said,
    symbols,
    text,
  } = useStockSearch(onOpen);
  // Another list comes up, or a stock goes to the surface: weak devices are found out by those.
  // Not by a letter: most of the work of that is not drawing, and no tier makes it less.
  const watch = useMotionWatch({
    isHeld: notHeld,
    ms: MOTION_MS,
    settleMs: SETTLE_MS,
  });
  const onMotion = useEffectEvent(watch);
  const { stocks } = results;
  useEffect(() => {
    if (stocks !== undefined || symbols.length > 0) {
      onMotion();
    }
  }, [stocks, symbols]);
  const isAsked = results.asked !== "";
  const isOn = highlighted !== undefined && on.has(highlighted.symbol);
  // While a list is on its way there is none, and nothing is highlighted: the bubble keeps the
  // stock it had. Its "?" is for a search that found nothing, or did not work.
  const [held, setHeld] = useState(highlighted);
  const isNone =
    isAsked &&
    (results.failed ||
      results.isOffline ||
      (results.isFresh && results.total === 0));
  const inBubble = isNone ? undefined : (highlighted ?? held);
  if (inBubble !== held) {
    setHeld(inBubble);
  }

  return (
    <div
      style={vars({
        "--dive-ink": weather.ink,
        "--dive-sea": weather.sea,
        "--dive-sky": weather.sky,
        "--dive-sun": weather.sun,
      })}
      className={cn(
        "dive flex flex-col",
        // The page is under a phone's notch already (`_app.tsx`): the sky goes up into it.
        inDialog ? "h-full" : "-mt-[env(safe-area-inset-top)] min-h-svh"
      )}
    >
      {!inDialog && <meta name="theme-color" content={weather.sky} />}
      <Autocomplete.Root {...root}>
        <div className="dive-sky sticky top-0 z-10 shrink-0 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:pt-6">
          <div className="mx-auto w-full max-w-5xl px-4">
            {children}
            <div className="flex items-center gap-3">
              <div className="dive-card dive-field flex h-14 min-w-0 flex-1 items-center gap-2.5 rounded-full pr-2 pl-2 lg:h-16">
                <span className="relative grid size-10 shrink-0 place-items-center lg:size-12">
                  {/* Every letter turns it a little further. */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    style={{ rotate: `${text.length * 45}deg` }}
                    className="dive-flower absolute inset-0 overflow-visible"
                  >
                    <path d={FLOWER} />
                  </svg>
                  <HugeiconsIcon
                    icon={Search01Icon}
                    strokeWidth={2.5}
                    className="relative size-5"
                  />
                </span>
                <SearchInput
                  inDialog={inDialog}
                  inputRef={inputRef}
                  isBlank={text === ""}
                  onKeyDown={onKeyDown}
                />
              </div>
              {close}
            </div>
            <Surface symbols={symbols} />
          </div>
        </div>
        <div className="dive-sea relative flex min-h-0 flex-1 flex-col">
          <Bubbles key={text} inWindow={!inDialog} seed={text.length} />
          <div
            className={cn(
              "relative mx-auto grid min-h-0 w-full max-w-5xl flex-1 px-4",
              inDialog && "grid-cols-[21rem_minmax(0,1fr)] gap-10"
            )}
          >
            {inDialog && (
              <Hero
                isNone={isNone}
                isOn={inBubble !== undefined && on.has(inBubble.symbol)}
                isReady={!isStale}
                noRoom={noRoom}
                onChoose={onChoose}
                onToggle={onToggle}
                stock={inBubble}
              />
            )}
            {/*
             * The dialog's has room at its sides for the outlines, which are outside of the cards.
             * On a page, a large window has the way back over the field, and a taller field.
             */}
            <div
              className={cn(
                "min-w-0 pt-11",
                inDialog
                  ? "-mx-3 min-h-0 overflow-y-auto overscroll-contain px-3 pb-6 [--clear-bottom:1.5rem] [--clear-top:3rem]"
                  : "pb-[calc(7rem+env(safe-area-inset-bottom))] [--clear-bottom:calc(7rem+env(safe-area-inset-bottom))] [--clear-top:calc(9.5rem+env(safe-area-inset-top))] lg:[--clear-top:14.25rem]"
              )}
            >
              <Said {...results} />
              <output className="sr-only">{said}</output>
              {isWaiting && <Waiting />}
              <Autocomplete.List
                className={cn(
                  "transition-opacity duration-150 motion-reduce:transition-none",
                  // Most answers are here before it dims.
                  isStale && "pointer-events-none opacity-50 delay-200"
                )}
              >
                {(group: Group) =>
                  group.items.length > 0 && (
                    <Autocomplete.Group
                      key={group.name}
                      items={group.items}
                      className="mb-7"
                    >
                      <Autocomplete.GroupLabel
                        className={
                          isAsked
                            ? "sr-only"
                            : "mb-3 font-heading text-lg leading-tight font-extrabold tracking-tight"
                        }
                      >
                        {group.name}
                      </Autocomplete.GroupLabel>
                      <div
                        role="presentation"
                        className="flex flex-col gap-3.5"
                      >
                        <Autocomplete.Collection>
                          {(stock: Stock, index: number) => (
                            <Catch
                              key={stock.symbol}
                              index={index}
                              // The bubble beside the list does that in the dialog.
                              isBest={!inDialog && isAsked && index === 0}
                              isOn={on.has(stock.symbol)}
                              noRoom={noRoom}
                              onChoose={onChoose}
                              onToggle={onToggle}
                              stock={stock}
                            />
                          )}
                        </Autocomplete.Collection>
                      </div>
                    </Autocomplete.Group>
                  )
                }
              </Autocomplete.List>
              {hasMore && <More />}
            </div>
          </div>
          {inDialog && (
            <Hints
              isOn={isOn}
              noRoom={noRoom}
              className="relative mx-auto h-14 w-full max-w-5xl"
            />
          )}
        </div>
      </Autocomplete.Root>
    </div>
  );
};
