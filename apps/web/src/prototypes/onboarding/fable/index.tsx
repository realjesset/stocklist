import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";

import type { OnboardingProps } from "../contract";
import type { Stock } from "../data";
import { SoloBar } from "./bars";
import { Categories } from "./categories";

import "./fable.css";
import {
  chosenIn,
  firstFew,
  listOf,
  sectionsOf,
  stocksBy,
  stocksText,
} from "./model";
import type { Step } from "./model";
import { comeBack, fly, leave, settle, snapshot } from "./motion";
import { Stocks, symbolClass } from "./stocks";

/** More chosen categories than this are counted in the introduction, not named. */
const NAMED = 3;

const toggled = <T,>(set: ReadonlySet<T>, value: T) => {
  const next = new Set(set);
  if (!next.delete(value)) {
    next.add(value);
  }
  return next;
};

/** How to read the bars: the two shapes, named. */
const BarKey = ({ className }: { className?: string }) => (
  <p
    className={cn(
      "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground lg:text-sm",
      className
    )}
  >
    <span className="mr-1">One bar per stock since last close:</span>
    <span className="flex items-center gap-1.5">
      <SoloBar move={{ dir: "up", level: 2, text: "" }} />
      up
      <SoloBar move={{ dir: "down", level: 2, text: "" }} />
      down
    </span>
  </p>
);

/** The watchlist as it grows, beside the stocks on a large window. */
const Watchlist = ({
  onRemove,
  stocks,
}: {
  onRemove: (symbol: string) => void;
  stocks: readonly Stock[];
}) => {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="hidden min-h-0 flex-1 flex-col lg:flex"
    >
      <h2
        id={headingId}
        className="flex items-baseline justify-between border-b pb-2 font-medium dither:border-b-2"
      >
        Your watchlist
        <span className="text-sm text-muted-foreground tabular-nums">
          {stocks.length}
        </span>
      </h2>
      {stocks.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">
          Nothing yet. Tick a stock and it lands here.
        </p>
      ) : (
        <ul className="-mr-2 min-h-0 overflow-y-auto">
          {stocks.map(({ name, symbol }) => (
            <li key={symbol} className="flex h-11 items-center gap-3">
              <span data-token={symbol} className={cn(symbolClass, "w-16")}>
                {symbol}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                {name}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${symbol}`}
                onClick={() => {
                  onRemove(symbol);
                }}
                className="size-11 text-muted-foreground"
              >
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

/**
 * What is picked so far and the way on. It is drawn twice: in the side column of a large
 * window, and on a small one as a bar along the bottom that stops short of the theme switcher.
 */
const Actions = ({
  categories,
  className,
  docked = false,
  onFinish,
  onNext,
  picked,
  step,
  toShow,
}: {
  /** Names of the chosen categories. */
  categories: readonly string[];
  className?: string;
  /** The bottom bar: it lists the picked symbols itself, having no watchlist beside it. */
  docked?: boolean;
  onFinish: () => void;
  onNext: () => void;
  picked: readonly string[];
  step: Step;
  /** How many stocks the second step opens with. */
  toShow: number;
}) => {
  const statusId = useId();
  const count = step === 1 ? categories.length : picked.length;
  const empty =
    step === 1
      ? "Nothing picked. Skip to start empty."
      : "Nothing picked. Your list starts empty.";

  return (
    <div className={className}>
      <output
        id={statusId}
        className="flex min-h-5 items-baseline gap-2 overflow-x-clip text-sm whitespace-nowrap text-muted-foreground max-[22.4rem]:text-xs lg:whitespace-normal dither:text-xs lg:dither:text-sm"
      >
        {count === 0 && <span className="whitespace-normal">{empty}</span>}
        {count > 0 && step === 1 && (
          <span className="truncate lg:overflow-visible lg:whitespace-normal">
            {count} picked: {categories.join(", ")}
          </span>
        )}
        {count > 0 && step === 2 && (
          <>
            <span>
              {count} picked{docked ? ":" : ""}
            </span>
            {docked && (
              <span className="flex gap-2.5">
                {picked.map((symbol) => (
                  <span
                    key={symbol}
                    data-token={symbol}
                    className="font-heading font-semibold text-foreground dither:font-normal"
                  >
                    {symbol}
                  </span>
                ))}
              </span>
            )}
          </>
        )}
      </output>
      {step === 1 ? (
        <Button
          size="lg"
          aria-disabled={count === 0}
          aria-describedby={statusId}
          onClick={onNext}
          className="h-13 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-lg:mr-27 max-[22.4rem]:px-3 max-[22.4rem]:text-base lg:min-w-56 lg:self-start"
        >
          {count === 0 ? "See stocks" : `See ${stocksText(toShow)}`}
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            data-icon="inline-end"
          />
        </Button>
      ) : (
        <Button
          size="lg"
          variant={count === 0 ? "outline" : "default"}
          aria-describedby={statusId}
          onClick={onFinish}
          className="h-13 max-lg:mr-27 max-[22.4rem]:px-3 max-[22.4rem]:text-base lg:min-w-56 lg:self-start"
        >
          {count === 0 ? "Skip for now" : `Finish with ${count}`}
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            data-icon="inline-end"
          />
        </Button>
      )}
    </div>
  );
};

const quiet =
  "h-11 px-2 text-base font-medium text-muted-foreground dither:text-sm";

/**
 * Two pages. On the first every category is a row with its stocks drawn as bars, one each.
 * On the second the chosen rows have become headings, and stocks come out of their bars.
 */
const FableOnboarding = ({ onBack, onDone }: OnboardingProps) => {
  const [step, setStep] = useState<Step>(1);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set());
  /** Symbols on the watchlist, newest first: the order they are shown and handed over in. */
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const changing = useRef(false);
  const before = useRef<ReadonlyMap<string, DOMRect>>(null);

  const sections = useMemo(() => sectionsOf(chosenIn(chosen)), [chosen]);
  const names = sections.map(({ category }) => category.name);
  const first = firstFew(sections.length);
  const toShow = sections.reduce(
    (sum, { stocks }) => sum + Math.min(first, stocks.length),
    0
  );
  const orphans = stocksBy(
    picked.filter(
      (symbol) =>
        !sections.some(({ category }) => category.symbols.includes(symbol))
    )
  );

  // A new step starts at its top, with its heading read out, and with what stayed from the
  // step before carried over to its new place.
  useLayoutEffect(() => {
    if (shownStep.current === step) {
      return;
    }
    shownStep.current = step;
    window.scrollTo({ behavior: "instant", top: 0 });
    headingRef.current?.focus({ preventScroll: true });
    const root = rootRef.current;
    const from = before.current;
    before.current = null;
    if (!root || !from) {
      return;
    }
    settle(root, from);
    if (step === 1) {
      comeBack(root);
    }
  }, [step]);

  const go = async (next: Step) => {
    const root = rootRef.current;
    if (changing.current || !root) {
      return;
    }
    changing.current = true;
    await leave(root);
    before.current = snapshot(root);
    setStep(next);
    changing.current = false;
  };

  const toggleStock = (symbol: string, source?: HTMLElement) => {
    if (picked.includes(symbol)) {
      setPicked(picked.filter((held) => held !== symbol));
      return;
    }
    // Drawn at once, so that its symbol can fly from the row to its place on the watchlist.
    flushSync(() => {
      setPicked([symbol, ...picked]);
    });
    if (source && rootRef.current) {
      fly(rootRef.current, source, symbol);
    }
  };

  const actions = {
    categories: names,
    onFinish: () => {
      onDone([...picked]);
    },
    onNext: () => {
      if (sections.length > 0) {
        void go(2);
      }
    },
    picked,
    step,
    toShow,
  };

  return (
    <main
      ref={rootRef}
      data-step={step}
      className="fable-onb min-h-(--screen) w-full lg:grid lg:grid-cols-[26rem_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-3 px-4 pt-2 lg:sticky lg:top-0 lg:h-(--screen) lg:gap-6 lg:self-start lg:py-8 lg:pr-4 lg:pl-10">
        <div className="-mr-2 -ml-3.5 flex items-center justify-between">
          <Button
            variant="ghost"
            className={quiet}
            onClick={
              step === 1
                ? onBack
                : () => {
                    void go(1);
                  }
            }
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            {step === 1 ? "Back" : "Categories"}
          </Button>
          <div className="flex items-center gap-1">
            <span className="px-2 text-sm text-muted-foreground tabular-nums">
              Step {step} of 2
            </span>
            {step === 1 && (
              <Button
                variant="ghost"
                className={cn(quiet, "text-foreground")}
                onClick={() => {
                  onDone([]);
                }}
              >
                Skip
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:gap-4">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-3xl leading-[1.1] font-semibold tracking-tight text-balance outline-hidden lg:text-5xl dither:font-normal dither:tracking-normal dither:uppercase"
          >
            {step === 1 ? "What do you follow?" : "Pick the ones to watch"}
          </h1>
          <p className="max-w-prose text-pretty text-muted-foreground lg:text-lg dither:text-sm lg:dither:text-base">
            {step === 1 &&
              "Pick the markets you like. Each one brings a few of its stocks to choose from."}
            {step === 2 &&
              (names.length > NAMED
                ? `The first few from each of your ${names.length} categories.`
                : `The first few from ${listOf(names)}.`)}
          </p>
        </div>
        {step === 1 ? (
          <BarKey className="max-lg:hidden" />
        ) : (
          <Watchlist stocks={stocksBy(picked)} onRemove={toggleStock} />
        )}
        <Actions
          {...actions}
          className="mt-auto hidden flex-col gap-3 lg:flex"
        />
      </div>
      <div className="px-4 pt-3 pb-36 lg:pt-8 lg:pr-10 lg:pb-24 lg:pl-12">
        {step === 1 ? (
          <>
            <BarKey className="mb-2 lg:hidden" />
            <Categories
              chosen={chosen}
              picked={picked}
              onToggle={(id) => {
                setChosen(toggled(chosen, id));
              }}
            />
          </>
        ) : (
          <Stocks
            sections={sections}
            orphans={orphans}
            picked={picked}
            expanded={expanded}
            onToggle={toggleStock}
            onExpand={(id) => {
              setExpanded(toggled(expanded, id));
            }}
          />
        )}
      </div>
      <Actions
        {...actions}
        docked
        className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t bg-background px-4 pt-2.5 pb-4 lg:hidden dither:border-t-2"
      />
    </main>
  );
};

export default FableOnboarding;
