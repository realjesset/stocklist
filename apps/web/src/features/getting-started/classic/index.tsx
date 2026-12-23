import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Stock } from "@/lib/api/queries";

import { Credits } from "../credits";
import { CatalogueFailed, PricesFailed } from "../failed";
import type { FlowProps } from "../flow";
import { listOf, stocksBy } from "../model";
import { Categories } from "./categories";
import { Loading } from "./loading";
import { Stocks, symbolClass } from "./stocks";

/** More chosen categories than this are counted in the introduction, not named. */
const NAMED = 3;

/** The watchlist as it grows, beside the stocks on a large window. It is not there while empty. */
const Watchlist = ({
  onRemove,
  stocks,
}: {
  onRemove: (symbol: string) => void;
  stocks: readonly Stock[];
}) => {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const [more, setMore] = useState(false);

  // There is more to scroll to for as long as the end of the list is out of sight.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        setMore(entries.at(-1)?.isIntersecting === false);
      },
      { root: listRef.current, rootMargin: "0px 0px 8px 0px" }
    );
    if (endRef.current) {
      observer.observe(endRef.current);
    }
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <section
      aria-labelledby={headingId}
      className="relative hidden min-h-40 flex-1 flex-col lg:flex"
    >
      <h2
        id={headingId}
        className="flex items-baseline justify-between border-b pb-2 font-medium"
      >
        Your watchlist
        <span className="text-sm text-muted-foreground tabular-nums">
          {stocks.length}
        </span>
      </h2>
      <ul
        ref={listRef}
        className="-mr-2 min-h-0 overflow-y-auto overscroll-contain motion-safe:scroll-smooth"
      >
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
              onClick={({ currentTarget }) => {
                // The button goes with its row: the next one takes the focus, or the one before.
                const row = currentTarget.closest("li");
                const next =
                  row?.nextElementSibling?.querySelector("button") ??
                  row?.previousElementSibling?.querySelector("button");
                next?.focus();
                onRemove(symbol);
              }}
              className="size-11 text-muted-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </Button>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" className="h-px" />
      </ul>
      {more && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-center bg-linear-to-t from-background via-background/80 to-transparent">
          {/* A shortcut for the pointer: the keyboard already scrolls the list row by row. */}
          <Button
            variant="outline"
            size="icon"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => {
              listRef.current?.scrollBy({
                top: listRef.current.clientHeight / 2,
              });
            }}
            className="pointer-events-auto rounded-full bg-background shadow-sm"
          >
            <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} />
          </Button>
        </div>
      )}
    </section>
  );
};

/** What is picked so far, for a screen reader: on the page, the picks show for themselves. */
const Status = ({
  flow: { picked, sections, step },
  id,
}: {
  flow: FlowProps;
  id: string;
}) => {
  const names =
    step === "categories"
      ? sections.map(({ category }) => category.name)
      : picked;

  return (
    <output id={id} className="sr-only">
      {names.length === 0
        ? "Nothing picked."
        : `${names.length} picked: ${names.join(", ")}`}
    </output>
  );
};

/**
 * The way on, along the bottom: of the side column on a large window, and of the whole of a
 * small one, where it stops short of the theme switcher. It comes after the choices.
 */
const Actions = ({ flow }: { flow: FlowProps }) => {
  const statusId = useId();
  const { chosen, onFinish, onNext, picked, step } = flow;
  const first = step === "categories";
  const empty = first ? chosen.size === 0 : picked.length === 0;
  const finish = empty ? "Skip for now" : `Finish with ${picked.length}`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col border-t bg-background px-4 pt-3 pb-4 lg:sticky lg:z-auto lg:col-start-1 lg:row-start-1 lg:self-end lg:border-t-0 lg:pt-4 lg:pb-8 lg:pl-10">
      <Status id={statusId} flow={flow} />
      <Button
        size="lg"
        variant={!first && empty ? "outline" : "default"}
        aria-disabled={first && empty}
        aria-describedby={statusId}
        onClick={first ? onNext : onFinish}
        className="h-13 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-lg:mr-27 max-[22.4rem]:px-3 max-[22.4rem]:text-base lg:min-w-56 lg:self-start"
      >
        {first ? "Next" : finish}
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2}
          data-icon="inline-end"
        />
      </Button>
    </div>
  );
};

const quiet = "h-11 px-2 text-base font-medium text-muted-foreground";

/** The rows of the step, or what stands in for them. */
const Content = ({ flow }: { flow: FlowProps }) => {
  const { catalogue, chosen, onToggleCategory, picked, step } = flow;
  const { onRetry } = catalogue;

  if (catalogue.status === "loading") {
    return <Loading step={step} />;
  }
  if (catalogue.status === "failed") {
    return <CatalogueFailed onRetry={onRetry} />;
  }
  return step === "categories" ? (
    <Categories
      categories={catalogue.categories}
      chosen={chosen}
      picked={picked}
      prices={catalogue.prices}
      onToggle={onToggleCategory}
    />
  ) : (
    <Stocks {...flow} />
  );
};

/**
 * The classic skin's getting started: two pages of rows. On the first every category is one.
 * On the second the chosen ones have become headings, with their stocks listed below.
 */
export const Classic = (flow: FlowProps) => {
  const { catalogue, onBack, onFinish, picked, sections, step } = flow;
  const { onRetry } = catalogue;
  const first = step === "categories";
  const names = sections.map(({ category }) => category.name);
  const from =
    names.length > NAMED
      ? `each of your ${names.length} categories`
      : listOf(names);
  const intro = first
    ? "Pick a few. Next, you choose what to watch from each."
    : `The first few from ${from}.`;

  return (
    <main className="min-h-svh w-full lg:grid lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 px-4 pt-2 lg:sticky lg:top-0 lg:col-start-1 lg:row-start-1 lg:h-svh lg:gap-6 lg:self-start lg:overflow-y-auto lg:pt-8 lg:pb-27 lg:pl-10">
        <div className="-mr-2 -ml-3.5 flex items-center justify-between">
          <Button variant="ghost" className={quiet} onClick={onBack}>
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            {first ? "Back" : "Categories"}
          </Button>
          {first && (
            <Button
              variant="ghost"
              className={cn(quiet, "text-foreground")}
              onClick={onFinish}
            >
              Skip
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-2 lg:gap-4">
          <h1
            tabIndex={-1}
            className="font-heading text-3xl leading-[1.1] font-semibold tracking-tight text-balance outline-hidden lg:text-5xl"
          >
            {first ? "What are you interested in?" : "Pick the ones to watch"}
          </h1>
          <p className="max-w-prose text-pretty text-muted-foreground lg:text-lg">
            {catalogue.pricesFailed ? (
              <PricesFailed onRetry={onRetry} />
            ) : (
              // Without the names of the categories there is nothing to say yet.
              (first || sections.length > 0) && intro
            )}
          </p>
        </div>
        {!first && picked.length > 0 && (
          <Watchlist
            stocks={stocksBy(picked, catalogue.stocks)}
            onRemove={(symbol) => {
              flow.onToggleStock(symbol);
            }}
          />
        )}
      </div>
      <div className="px-4 pt-3 pb-28 lg:pt-8 lg:pr-10 lg:pb-24 lg:pl-12">
        <Content flow={flow} />
        {/* On a large window it fits in the space below the categories. */}
        <Credits
          categories={
            first
              ? catalogue.categories
              : sections.map(({ category }) => category)
          }
          className="mt-6 lg:mt-2 lg:-mb-16 lg:h-14 lg:pr-28"
        />
      </div>
      <Actions flow={flow} />
    </main>
  );
};
