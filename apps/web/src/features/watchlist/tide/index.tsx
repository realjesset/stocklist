import "./tide.css";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { vars } from "@/features/getting-started/orbit/looks";
import { RangeChoice } from "@/features/stock/controls";
import { moveOver, withTrade } from "@/features/stock/figures";
import { Incomplete } from "@/features/stock/parts";
import { useOpenStock } from "@/features/stock/use-view";
import { RANGE_NAMES } from "@/features/stock/view";
import { showTier } from "@/lib/effects/quality";
import { useMotionWatch } from "@/lib/effects/use-motion-watch";
import { toMove } from "@/lib/stocks/figures";
import { useAppliedTheme } from "@/lib/theme/store";
import { useMediaQuery } from "@/lib/use-media-query";
import { useWide } from "@/lib/wide";

import type { PageProps } from "../page";
import { Buoy } from "./buoy";
import { holdOf, isDown, settle } from "./float";
import type { Held } from "./float";
import { countOf, labelOf, pictureOf, shortOf } from "./picture";
import { SearchButton } from "./search-button";
import { Sheet } from "./sheet";
import { useSceneSize } from "./use-scene-size";
import { Water } from "./water";
import { keepWeather, weatherOf } from "./weather";

/** The longest that anything here moves for: the stocks to other heights, the last one late. */
const MOTION_MS = 1200;
/** Left out after it, as in the cards of getting started: what still plays is not a probe. */
const SETTLE_MS = 600;
/** As in tide.css: a phone on its side, where the chart is over the right of the page. */
const ON_ITS_SIDE =
  "(orientation: landscape) and (height < 34rem) and (width < 64rem)";
const notHeld = () => false;

const rowOf = (list: HTMLElement | null, symbol: string) =>
  [...(list?.children ?? [])].find(
    (row) => row instanceof HTMLElement && row.dataset.row === symbol
  );

/** The focus goes there, and the window only as far as it takes to show it. */
const focusOn = (list: HTMLElement | null, symbol: string) => {
  const row = rowOf(list, symbol);
  row?.querySelector("button")?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: "nearest", inline: "nearest" });
};

/**
 * Scrolls the window only as far as it takes to show a stock at `y` in the scene: where it is
 * going, which it may still be on its way to. With the same room around it as for the focus.
 */
const showAt = (list: HTMLElement | null, symbol: string, y: number) => {
  const row = rowOf(list, symbol);
  const scene = list?.parentElement;
  if (!row || !scene) {
    return;
  }
  const { scrollMarginBottom, scrollMarginTop } = getComputedStyle(row);
  const top = scene.getBoundingClientRect().top + y;
  const over = top - Number(scrollMarginTop.replace("px", ""));
  const under =
    top +
    row.getBoundingClientRect().height +
    Number(scrollMarginBottom.replace("px", "")) -
    window.innerHeight;
  if (over < 0 || under > 0) {
    window.scrollBy({ top: over < 0 ? over : Math.min(under, over) });
  }
};

/**
 * The watchlist of the orbit skin: all of it in one picture. The waterline is no change, what is
 * up floats over it and what is down under it, and the average is the sun. Another range sends
 * every stock to another height. Which changes are shown is up to `picture.ts`, and where each
 * one goes to `float.ts`.
 */
export const Tide = ({
  chosen,
  headingRef,
  holdings: { detail: open, incomplete, observe, onRetry, stocks },
  onChoose,
  onView,
  view,
}: PageProps) => {
  const { mode } = useAppliedTheme();
  const { close: leave } = useOpenStock();
  const wide = useWide();
  const onItsSide = useMediaQuery(ON_ITS_SIDE);
  const listRef = useRef<HTMLUListElement>(null);
  const { measure, scene } = useSceneSize();
  // Before the first paint: the stylesheet goes by the tier.
  useLayoutEffect(showTier, []);

  const [shown, setShown] = useState(() =>
    pictureOf(undefined, view.range, stocks)
  );
  const picture = pictureOf(shown, view.range, stocks);
  if (picture !== shown) {
    setShown(picture);
  }
  const { average, floating, partial, range } = picture;
  const moves = floating.map(({ change }) =>
    change === undefined ? undefined : moveOver(change)
  );
  const overall =
    average === null || average === undefined ? undefined : toMove(average);

  // A trade changes the figures at once, but only sends them elsewhere once it adds up.
  const [held, setHeld] = useState<Held>(picture);
  const placed = holdOf(held, picture);
  if (placed !== held) {
    setHeld(placed);
  }
  const tide = useMemo(
    () => scene && settle(placed.floating, placed.average, scene),
    [placed, scene]
  );
  const down = isDown(placed);
  const weather = weatherOf(down, mode);
  useEffect(() => {
    keepWeather(down);
  }, [down]);
  // The chart then lies over the controls at the top: what cannot be seen takes no focus.
  const covered = onItsSide && open !== undefined;
  const close = () => {
    if (open && rowOf(listRef.current, open.symbol)) {
      focusOn(listRef.current, open.symbol);
    } else {
      // One from the search, which is not in the scene.
      headingRef.current?.focus({ preventScroll: true });
    }
    leave();
  };
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    // Not one that something else has taken, like the search over the page, or that only ends
    // what is being typed.
    const isTaken =
      event.defaultPrevented ||
      (event.target instanceof Element &&
        event.target.closest('[role="dialog"]') !== null);
    if (event.key === "Escape" && open && !isTaken && !event.isComposing) {
      close();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      onEscape(event);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, []);
  // The one that was pressed comes out from behind its chart, and so does the one that the
  // address opens, once every stock has a change and is sent to its place. Once more when the
  // scene has another width, as it has beside a chart on a large window: every stock is
  // somewhere else then. With the chart gone, it is the one that has the focus back. Never for
  // a price after that: a tick does not ask this.
  const placedIn = floating.every(({ change }) => change !== undefined)
    ? scene?.width
    : undefined;
  const onShow = useEffectEvent((opened: string | undefined) => {
    const symbol =
      opened ??
      listRef.current?.querySelector<HTMLElement>(":scope > :focus-within")
        ?.dataset.row;
    const place = symbol === undefined ? undefined : tide?.places.get(symbol);
    if (symbol !== undefined && place) {
      showAt(listRef.current, symbol, place.y);
    }
  });
  useEffect(() => {
    if (placedIn !== undefined) {
      onShow(chosen);
    }
  }, [chosen, placedIn]);

  // Weak devices are found out here too, though not by the launch: the monitor judges nothing
  // in its first seconds, when things still load. It goes by the moves to other heights after
  // those, and needs several of them.
  const watch = useMotionWatch({
    isHeld: notHeld,
    ms: MOTION_MS,
    settleMs: SETTLE_MS,
  });
  const onMotion = useEffectEvent(watch);
  useEffect(() => {
    if (tide) {
      onMotion();
    }
  }, [tide]);

  // A press on the open one closes it, as `aria-expanded` promises.
  const onOpen = useCallback(
    (stock: string) => {
      if (stock === chosen) {
        leave();
      } else if (chosen === undefined) {
        onChoose(stock);
      } else {
        // In place of the open one: going back closes it, and does not go through them all.
        onView({ stock });
      }
    },
    [chosen, leave, onChoose, onView]
  );
  const { places } = tide ?? {};
  const onArrow = useCallback(
    (symbol: string, way: -1 | 1) => {
      const byHeight = [...(places ?? [])]
        .toSorted(([, a], [, b]) => a.y - b.y || a.x - b.x)
        .map(([other]) => other);
      const next = byHeight[byHeight.indexOf(symbol) + way];
      if (next !== undefined) {
        focusOn(listRef.current, next);
      }
    },
    [places]
  );
  const counts = countOf(moves);

  return (
    <div
      data-open={open ? "" : undefined}
      style={vars({
        "--tide-ink": weather.ink,
        "--tide-sea": weather.sea,
        "--tide-sky": weather.sky,
        "--tide-sun": weather.sun,
      })}
      className="tide"
    >
      <meta name="theme-color" content={weather.sky} />
      {/*
       * Without a scrollbar: a long scene would get one, and be narrower by it. Where that takes
       * the sun from beside the rows, it would fit with one and scroll without one, in turns.
       */}
      <main
        data-hide-window-scrollbar=""
        className="tide-main flex min-h-svh flex-col"
      >
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-3 pb-3 lg:px-8 lg:pt-6">
          <div className="min-w-0">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-3xl leading-none font-extrabold tracking-tight outline-hidden lg:text-5xl"
            >
              {counts === undefined ? (
                "Your watchlist"
              ) : (
                <>
                  <span className="sr-only">Your watchlist: </span>
                  {counts}
                </>
              )}
            </h1>
            <p className="mt-1.5 leading-tight tabular-nums lg:text-lg">
              {overall && (
                <>
                  <span className="font-bold">{overall.text}</span> on average
                  {partial && " so far"},{" "}
                </>
              )}
              {overall ? RANGE_NAMES[range].toLowerCase() : RANGE_NAMES[range]}
            </p>
          </div>
          {/*
           * One row that goes under the heading as a whole, so that none of them is left alone
           * on a line. On a phone the range alone is left, under the heading.
           */}
          <div className="contents sm:flex sm:min-w-0 sm:grow sm:items-center sm:justify-end sm:gap-x-6">
            {/* A small window has it at the bottom, in `AppNav`. */}
            <SearchButton className="max-lg:hidden" />
            {/* Beside a chart it gives way, down to what six short names take. */}
            <RangeChoice
              inert={covered}
              value={view.range}
              onChange={(next) => {
                onView({ range: next });
              }}
              className="w-full rounded-full sm:w-88 lg:w-60 lg:max-w-88 lg:grow"
            />
          </div>
          {incomplete && (
            <div className="w-full sm:order-last">
              <Incomplete onRetry={onRetry} />
            </div>
          )}
        </header>
        <section
          ref={measure}
          aria-label="Your stocks"
          className="relative min-h-72 flex-1"
        >
          {tide && (
            <div
              // Only when it scrolls: measured heights are rounded, and could add a pixel.
              style={{
                height:
                  scene && tide.height > scene.height
                    ? `${tide.height}px`
                    : "100%",
              }}
              className="tide-scene absolute inset-x-0 top-0"
            >
              <Water
                average={average === null ? "–" : shortOf(overall, average)}
                partial={partial}
                tide={tide}
                turn={range}
              />
              <ul ref={listRef}>
                {stocks.map((stock, index) => {
                  const { symbol } = stock;
                  const place = tide.places.get(symbol);
                  const move = moves[index];
                  return (
                    place && (
                      <Buoy
                        key={symbol}
                        dir={move?.dir ?? "flat"}
                        dive={tide.line - place.y}
                        index={index}
                        label={labelOf(
                          stock,
                          move,
                          withTrade(symbol, stock.snapshot, stock.trade)
                        )}
                        logo={tide.logo}
                        observe={observe}
                        onArrow={onArrow}
                        onOpen={onOpen}
                        open={symbol === chosen}
                        reachable={wide || !open}
                        stale={range !== view.range}
                        symbol={symbol}
                        text={shortOf(move, floating[index]?.change)}
                        x={place.x}
                        y={place.y}
                      />
                    )
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </main>
      {open && (
        <Sheet
          key={open.symbol}
          holding={open}
          onClose={close}
          onView={onView}
          view={view}
        />
      )}
    </div>
  );
};
