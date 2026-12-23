import "./swipe.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { createMonitor, watchMotion } from "@/lib/effects/monitor";
import type { Monitor } from "@/lib/effects/monitor";
import {
  getTier,
  isForced,
  showTier,
  stepDown,
  subscribeTier,
} from "@/lib/effects/quality";
import { useAppliedTheme } from "@/lib/theme/store";

import { useHistories } from "../catalogue";
import type { FlowProps } from "../flow";
import { Answers } from "./answers";
import { RANGES } from "./chart";
import type { Range } from "./chart";
import { Tickers, Top, Unready } from "./frame";
import type { Way } from "./hand";
import { dress, lookOf } from "./looks";
import { More, Onward, Picks } from "./picks";
import { StockCard } from "./stock-card";
import type { Place } from "./stock-card";
import { useHand } from "./use-hand";

const TITLE = "Swipe right on what you like";
/** Cards behind the front one that are drawn: the last of them out of sight, loading its logo. */
const BEHIND = 3;
/** Decided ones that stay drawn, so that they can fly out, and come back on Undo. */
const FLOWN = 3;
/** How long a swipe, undo or drag start is watched for slow frames, in milliseconds. */
const MOTION_MS = 700;
/** Extra quiet time after motion ends so chart draw and spring-back finish before any probe. */
const SETTLE_MS = 600;

const placeOf = (offset: number, way: Way | undefined): Place => {
  switch (offset) {
    case 0: {
      return "0";
    }
    case 1: {
      return "1";
    }
    case 2: {
      return "2";
    }
    default: {
      return way ?? "3";
    }
  }
};

const Deck = ({ flow }: { flow: FlowProps }) => {
  const {
    catalogue: { onRetry, prices, pricesFailed },
    onBack,
    onFinish,
    picked,
    sections,
  } = flow;
  const { mode } = useAppliedTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const answersRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const monitorRef = useRef<Monitor>(null);
  const stopMotionRef = useRef<() => void>(null);
  const reducedRef = useRef<MediaQueryList>(null);

  // Before the first paint: the stylesheets go by the tier, also for someone who lands here.
  useLayoutEffect(showTier, []);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    // Nothing is watched where there is nothing to find out: on the lowest tier, or a held one.
    if (getTier() !== "low" && !isForced()) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      reducedRef.current = reduced;
      const monitor = createMonitor(stepDown);
      monitorRef.current = monitor;
      const stopMotion = () => {
        stopMotionRef.current?.();
        stopMotionRef.current = null;
      };
      const hold = () => {
        monitor.hold();
      };
      const onReduced = () => {
        if (reduced.matches) {
          stopMotion();
        }
      };
      const unsubscribe = subscribeTier(() => {
        if (getTier() === "low") {
          stopMotion();
          monitorRef.current = null;
        } else {
          monitor.hold();
        }
      });
      const controller = new AbortController();
      document.addEventListener("visibilitychange", hold, {
        signal: controller.signal,
      });
      window.addEventListener("resize", hold, { signal: controller.signal });
      reduced.addEventListener("change", onReduced, {
        signal: controller.signal,
      });
      cleanup = () => {
        unsubscribe();
        controller.abort();
        stopMotion();
        monitorRef.current = null;
        reducedRef.current = null;
      };
    }
    return cleanup;
  }, []);

  const watch = () => {
    if (
      !monitorRef.current ||
      reducedRef.current?.matches === true ||
      getTier() === "low"
    ) {
      return;
    }
    stopMotionRef.current?.();
    stopMotionRef.current = watchMotion(monitorRef.current, {
      isHeld: () => draggingRef.current,
      ms: MOTION_MS,
      settleMs: SETTLE_MS,
    });
  };

  const {
    at,
    card,
    dealAgain,
    decide,
    early,
    hand,
    last,
    over,
    picks,
    setEarly,
    undo,
  } = useHand(flow, { onMotion: watch, scopeRef: rootRef });
  const [range, setRange] = useState<Range>(RANGES[2]);
  const wasOver = useRef(over);
  // For the cards of this hand and no others: one kept from a category that another tab took
  // off is among them, and the stocks that are not dealt are not.
  const charted = useMemo(
    () => hand.cards.map(({ stock }) => stock.symbol),
    [hand.cards]
  );
  const { histories, refetch: retryHistories } = useHistories(charted);

  // Swapping Answers and More removes the focused button: move focus to the heading.
  useLayoutEffect(() => {
    if (wasOver.current === over) {
      return;
    }
    wasOver.current = over;
    if (document.activeElement === document.body) {
      rootRef.current?.querySelector("h1")?.focus({ preventScroll: true });
    }
  }, [over]);

  const { category } = card ?? last?.card ?? sections[0] ?? {};
  const look = lookOf(category?.id ?? "", mode);

  return (
    <div ref={rootRef} style={dress(look)} className="orbit">
      <meta name="theme-color" content={look.page} />
      <main className="orbit-screen">
        <div
          data-leave=""
          className="@container-size relative [grid-area:stage]"
        >
          {card && !over && (
            <div key={card.stock.symbol} aria-hidden="true">
              <Tickers symbols={[card.stock.symbol, category?.name ?? ""]} />
            </div>
          )}
          {!early &&
            hand.cards.map((item, index) => {
              const offset = index - at;
              if (offset < -FLOWN || offset > BEHIND) {
                return null;
              }
              const { symbol } = item.stock;
              return (
                <StockCard
                  // By the deal as well: a stock that comes round again is a card of its own, not
                  // the one that flew out and is still at the side.
                  key={`${hand.round}:${symbol}`}
                  card={item}
                  history={
                    histories === null || histories === "failed"
                      ? histories
                      : histories.get(symbol)
                  }
                  onDecide={decide}
                  onDragEnd={() => {
                    draggingRef.current = false;
                  }}
                  onDragStart={() => {
                    draggingRef.current = true;
                    watch();
                  }}
                  onLean={(lean) => {
                    answersRef.current?.style.setProperty(
                      "--lean",
                      lean.toFixed(3)
                    );
                  }}
                  onRange={setRange}
                  onRetry={() => {
                    onRetry();
                    if (histories === "failed") {
                      void retryHistories();
                    }
                  }}
                  place={placeOf(offset, hand.decided[index]?.way)}
                  range={range}
                  snapshot={prices.get(symbol)}
                  teaches={index === 0 && at === 0}
                  unpriced={pricesFailed}
                  zIndex={hand.cards.length - index}
                />
              );
            })}
          {over && <Picks flow={flow} />}
        </div>
        <Top title={TITLE} onBack={onBack} onFinish={onFinish} />
        <p aria-live="polite" className="sr-only">
          {card &&
            !over &&
            `${card.stock.name}, ${card.category.name}, card ${at + 1} of ${hand.cards.length}`}
        </p>
        <div
          ref={answersRef}
          data-leave=""
          className="swipe-info @container relative z-1 flex min-h-20 flex-wrap content-center items-center justify-center gap-x-3 gap-y-2 px-6 [grid-area:info]"
        >
          {over ? (
            <More
              flow={flow}
              onDeal={dealAgain}
              onReturn={
                card &&
                (() => {
                  setEarly(false);
                })
              }
            />
          ) : (
            <Answers
              last={last}
              onDecide={decide}
              onUndo={undo}
              picks={picks}
            />
          )}
        </div>
        <Onward
          over={over}
          picked={picked}
          onNext={() => {
            if (over) {
              onFinish();
            } else {
              setEarly(true);
            }
          }}
        />
      </main>
    </div>
  );
};

/**
 * The orbit skin's second step: random stocks from the chosen categories as a stack of cards.
 * One swiped to the right goes on the watchlist, one to the left does not. The page wears the
 * colours of the category that the card in front is from.
 */
export const Swipe = (flow: FlowProps) =>
  flow.catalogue.status === "ready" ? (
    <Deck flow={flow} />
  ) : (
    <Unready flow={flow} title={TITLE} />
  );
