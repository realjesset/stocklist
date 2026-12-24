import "./tide.css";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { buttonVariants } from "@/components/ui/button";
import { vars } from "@/features/getting-started/orbit/looks";
import { showTier } from "@/lib/effects/quality";
import { useMotionWatch } from "@/lib/effects/use-motion-watch";
import { toMove } from "@/lib/stocks/figures";
import { useAppliedTheme } from "@/lib/theme/store";
import { useMediaQuery } from "@/lib/use-media-query";

import { RangeChoice } from "../controls";
import { moveOver, withTrade } from "../figures";
import type { PageProps } from "../page";
import { Incomplete } from "../parts";
import { RANGE_NAMES } from "../view";
import { Buoy } from "./buoy";
import { holdOf, isDown, settle } from "./float";
import type { Held } from "./float";
import { countOf, labelOf, pictureOf, shortOf } from "./picture";
import { Sheet } from "./sheet";
import { useSceneSize } from "./use-scene-size";
import { Water } from "./water";
import { weatherOf } from "./weather";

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
  holdings: { incomplete, observe, onRetry, stocks },
  onView,
  view,
}: PageProps) => {
  const { mode } = useAppliedTheme();
  const wide = useMediaQuery("(min-width: 64rem)");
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
  const weather = weatherOf(isDown(placed), mode);

  const open = stocks.find(({ symbol }) => symbol === chosen);
  // The chart then lies over the controls at the top: what cannot be seen takes no focus.
  const covered = onItsSide && open !== undefined;
  const close = () => {
    if (open) {
      focusOn(listRef.current, open.symbol);
    }
    onView({ stock: undefined });
  };
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    // Not one that something else has taken, or that only ends what is being typed.
    if (
      event.key === "Escape" &&
      open &&
      !event.defaultPrevented &&
      !event.isComposing
    ) {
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
  // address opens, once every stock has a change and is sent to its place. Never for a price
  // after that: a tick does not ask this.
  const ready =
    tide !== undefined && floating.every(({ change }) => change !== undefined);
  const onShow = useEffectEvent((symbol: string) => {
    const place = tide?.places.get(symbol);
    if (place) {
      showAt(listRef.current, symbol, place.y);
    }
  });
  useEffect(() => {
    if (ready && chosen !== undefined) {
      onShow(chosen);
    }
  }, [chosen, ready]);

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
      onView({ stock: stock === chosen ? undefined : stock });
    },
    [chosen, onView]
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
      <main className="tide-main flex min-h-svh flex-col">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-3 pb-3 lg:px-8 lg:pt-6">
          <div className="min-w-0 max-sm:flex-1">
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
          <Link
            to="/getting-started/$step"
            params={{ step: "stocks" }}
            inert={covered}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-11 px-3 text-base font-bold sm:order-last"
            )}
          >
            Edit
          </Link>
          <RangeChoice
            inert={covered}
            value={view.range}
            onChange={(next) => {
              onView({ range: next });
            }}
            className="w-full rounded-full sm:ml-auto sm:w-88"
          />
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
                    ? `${Math.ceil(tide.height)}px`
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
          kind={view.chart}
          onClose={close}
          onKind={(chart) => {
            onView({ chart });
          }}
          stale={open.range !== view.range}
        />
      )}
    </div>
  );
};
