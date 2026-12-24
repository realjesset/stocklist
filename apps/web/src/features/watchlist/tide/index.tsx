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
import { priceOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { useAppliedTheme } from "@/lib/theme/store";

import { RangeChoice } from "../controls";
import { NO_CHANGE, figuresOf } from "../figures";
import type { PageProps } from "../page";
import { Incomplete } from "../parts";
import { RANGE_NAMES } from "../view";
import { Buoy } from "./buoy";
import { isCalm, settle } from "./float";
import type { Floating } from "./float";
import { Sheet } from "./sheet";
import { useSceneSize } from "./use-scene-size";
import { Water } from "./water";
import { weatherOf } from "./weather";

const whole = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
  style: "percent",
});

/** Over 100%, the hundredths of one no longer say anything. */
const shortOf = (move: Move | undefined, change: Floating["change"]) => {
  if (!move) {
    return "…";
  }
  if (move === NO_CHANGE) {
    return "–";
  }
  return Math.abs(change ?? 0) >= 1 ? whole.format(change ?? 0) : move.text;
};

const spokenOf = (move: Move | undefined) => {
  if (!move) {
    return "loading";
  }
  return move.dir === "flat"
    ? move.text
    : `${move.dir} ${move.text.replace(/^[+−]/u, "")}`;
};

const focusOn = (list: HTMLElement | null, symbol: string) => {
  [...(list?.children ?? [])]
    .find((row) => row instanceof HTMLElement && row.dataset.row === symbol)
    ?.querySelector("button")
    ?.focus({ preventScroll: true });
};

/** "8 up, 2 down", or nothing before the first prices. */
const countOf = (moves: readonly (Move | undefined)[]) => {
  const known = moves.filter(
    (move) => move !== undefined && move !== NO_CHANGE
  );
  const parts = (["up", "down", "flat"] as const).flatMap((dir) => {
    const count = known.filter((move) => move?.dir === dir).length;
    return count > 0 ? [`${count} ${dir}`] : [];
  });
  return parts.length > 0 ? parts.join(", ") : undefined;
};

/**
 * The watchlist of the orbit skin: all of it in one picture. The waterline is no change, what is
 * up floats over it and what is down under it, and the average is the sun. Another range sends
 * every stock to another height. Where each one goes is up to `float.ts`.
 */
export const Tide = ({
  chosen,
  headingRef,
  holdings: { incomplete, observe, onRetry, stocks },
  onView,
  view,
}: PageProps) => {
  const { mode } = useAppliedTheme();
  const listRef = useRef<HTMLUListElement>(null);
  const { measure, scene } = useSceneSize();
  // Before the first paint: the stylesheet goes by the tier.
  useLayoutEffect(showTier, []);

  const figures = stocks.map((stock) => ({
    ...figuresOf(stock),
    name: stock.name,
    range: stock.range,
    symbol: stock.symbol,
  }));
  const changes = figures.flatMap(({ change }) => change ?? []);
  const average =
    changes.length === 0
      ? undefined
      : changes.reduce((total, change) => total + change, 0) / changes.length;
  const overall = average === undefined ? undefined : toMove(average);
  const weather = weatherOf(overall, mode);

  // A trade changes the figures at once, but only sends them elsewhere once it adds up.
  const now = figures.map(({ change, symbol }): Floating => ({
    change,
    symbol,
  }));
  const [held, setHeld] = useState({ average, floating: now });
  if (!isCalm(held.floating, now)) {
    setHeld({ average, floating: now });
  }
  const { average: around, floating } = held;
  const tide = useMemo(
    () => scene && settle(floating, around, scene),
    [around, floating, scene]
  );

  const open = stocks.find(({ symbol }) => symbol === chosen);
  const close = () => {
    if (open) {
      focusOn(listRef.current, open.symbol);
    }
    onView({ stock: undefined });
  };
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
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

  const onOpen = useCallback(
    (stock: string) => {
      onView({ stock });
    },
    [onView]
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
  // What is drawn: the one before, for as long as the one asked for loads.
  const range = stocks[0]?.range ?? view.range;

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
              {countOf(figures.map(({ move }) => move)) ?? "Your watchlist"}
            </h1>
            <p className="mt-1.5 leading-tight tabular-nums lg:text-lg">
              {overall && (
                <>
                  <span className="font-bold">{overall.text}</span> on
                  average,{" "}
                </>
              )}
              {overall ? RANGE_NAMES[range].toLowerCase() : RANGE_NAMES[range]}
            </p>
          </div>
          <Link
            to="/getting-started/$step"
            params={{ step: "stocks" }}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-11 px-3 text-base font-bold sm:order-last"
            )}
          >
            Edit
          </Link>
          <RangeChoice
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
              <Water average={overall?.text} tide={tide} turn={range} />
              <ul ref={listRef}>
                {figures.map(
                  (
                    { change, move, name, range: own, snapshot, symbol },
                    index
                  ) => {
                    const place = tide.places.get(symbol);
                    return (
                      place && (
                        <Buoy
                          key={symbol}
                          dir={move?.dir ?? "flat"}
                          dive={tide.line - place.y}
                          index={index}
                          label={`${name.trim() || symbol}, ${symbol}, ${spokenOf(move)}, ${priceOf(snapshot)}`}
                          logo={tide.logo}
                          observe={observe}
                          onArrow={onArrow}
                          onOpen={onOpen}
                          open={symbol === chosen}
                          stale={own !== view.range}
                          symbol={symbol}
                          text={shortOf(move, change)}
                          x={place.x}
                          y={place.y}
                        />
                      )
                    );
                  }
                )}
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
