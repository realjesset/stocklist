import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId } from "react";

import { Button } from "@/components/ui/button";

import type { Stock } from "../data";
import type { FlowProps } from "../flow";
import { listOf, stocksBy } from "../model";
import { Categories } from "./categories";
import { Stocks, symbolClass } from "./stocks";

/** More chosen categories than this are counted in the introduction, not named. */
const NAMED = 3;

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
        className="flex items-baseline justify-between border-b pb-2 font-medium"
      >
        Your watchlist
        <span className="text-sm text-muted-foreground tabular-nums">
          {stocks.length}
        </span>
      </h2>
      {stocks.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">
          Nothing yet. Tick one and it lands here.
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

/** What is picked so far, in one line. */
const Status = ({
  docked,
  flow: { picked, sections, step },
  id,
}: {
  docked: boolean;
  flow: FlowProps;
  id: string;
}) => {
  const names = sections.map(({ category }) => category.name);
  const categories =
    names.length === 0
      ? "Nothing picked. Skip to start empty."
      : `${names.length} picked: ${names.join(", ")}`;
  const stocks =
    picked.length === 0
      ? "Nothing picked. Your list starts empty."
      : `${picked.length} picked${docked ? ":" : ""}`;

  return (
    <output
      id={id}
      className="flex min-h-5 items-baseline gap-2 overflow-x-clip text-sm whitespace-nowrap text-muted-foreground max-[22.4rem]:text-xs lg:whitespace-normal"
    >
      <span className="truncate lg:overflow-visible lg:whitespace-normal">
        {step === "categories" ? categories : stocks}
      </span>
      {docked && step === "stocks" && (
        <span className="flex gap-2.5">
          {picked.map((symbol) => (
            <span
              key={symbol}
              data-token={symbol}
              className="font-heading font-semibold text-foreground"
            >
              {symbol}
            </span>
          ))}
        </span>
      )}
    </output>
  );
};

/**
 * What is picked so far and the way on. It is drawn twice: in the side column of a large
 * window, and on a small one as a bar along the bottom that stops short of the theme switcher.
 */
const Actions = ({
  className,
  docked = false,
  flow,
}: {
  className?: string;
  /** The bottom bar: it lists the picked symbols itself, having no watchlist beside it. */
  docked?: boolean;
  flow: FlowProps;
}) => {
  const statusId = useId();
  const { chosen, onFinish, onNext, picked, step } = flow;
  const first = step === "categories";
  const empty = first ? chosen.size === 0 : picked.length === 0;
  const finish = empty ? "Skip for now" : `Finish with ${picked.length}`;

  return (
    <div className={className}>
      <Status id={statusId} flow={flow} docked={docked} />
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

/**
 * The classic skin's getting started: two pages of rows. On the first every category is one.
 * On the second the chosen ones have become headings, with their stocks listed below.
 */
export const Classic = (flow: FlowProps) => {
  const { chosen, onBack, onSkip, onToggleCategory, picked, sections, step } =
    flow;
  const first = step === "categories";
  const names = sections.map(({ category }) => category.name);
  const from =
    names.length > NAMED
      ? `each of your ${names.length} categories`
      : listOf(names);

  return (
    <main className="min-h-(--screen) w-full lg:grid lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 px-4 pt-2 lg:sticky lg:top-0 lg:h-(--screen) lg:gap-6 lg:self-start lg:py-8 lg:pr-4 lg:pl-10">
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
              onClick={onSkip}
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
            {first ? "What do you follow?" : "Pick the ones to watch"}
          </h1>
          <p className="max-w-prose text-pretty text-muted-foreground lg:text-lg">
            {first
              ? "Pick the markets you like. Each one brings a few picks to choose from."
              : `The first few from ${from}.`}
          </p>
        </div>
        {!first && (
          <Watchlist
            stocks={stocksBy(picked)}
            onRemove={(symbol) => {
              flow.onToggleStock(symbol);
            }}
          />
        )}
        <Actions
          flow={flow}
          className="mt-auto hidden flex-col gap-3 lg:flex"
        />
      </div>
      <div className="px-4 pt-3 pb-36 lg:pt-8 lg:pr-10 lg:pb-24 lg:pl-12">
        {first ? (
          <Categories
            chosen={chosen}
            picked={picked}
            onToggle={onToggleCategory}
          />
        ) : (
          <Stocks {...flow} />
        )}
      </div>
      <Actions
        flow={flow}
        docked
        className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t bg-background px-4 pt-2.5 pb-4 lg:hidden"
      />
    </main>
  );
};
