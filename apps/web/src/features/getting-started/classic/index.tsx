import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Stock } from "@/lib/api/queries";

import { Credits } from "../credits";
import { CatalogueFailed, Incomplete } from "../failed";
import type { FlowProps } from "../flow";
import { listOf, stocksBy } from "../model";
import { takeOver } from "../motion";
import { Categories } from "./categories";
import { symbolClass } from "./lines";
import { Loading } from "./loading";
import { FIRST_INTRO, NO_INTRO, Shell, navButton, nextButton } from "./shell";
import { Stocks } from "./stocks";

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

/** The way on. */
const Actions = ({ flow }: { flow: FlowProps }) => {
  const statusId = useId();
  const { chosen, onFinish, onNext, picked, step } = flow;
  const first = step === "categories";
  const empty = first ? chosen.size === 0 : picked.length === 0;
  const finish = empty ? "Skip for now" : `Finish with ${picked.length}`;

  return (
    <>
      <Status id={statusId} flow={flow} />
      <Button
        size="lg"
        variant={!first && empty ? "outline" : "default"}
        aria-disabled={first && empty}
        aria-describedby={statusId}
        onClick={first ? onNext : onFinish}
        className={cn(
          nextButton,
          "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-[22.4rem]:px-3 max-[22.4rem]:text-base"
        )}
      >
        {first ? "Next" : finish}
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2}
          data-icon="inline-end"
        />
      </Button>
    </>
  );
};

const quiet = cn(navButton, "text-muted-foreground");

/** The rows of the step, once there is something to pick from. */
const Rows = ({ flow }: { flow: FlowProps }) => {
  const { catalogue, chosen, onToggleCategory, picked, step } = flow;
  const { onRetry } = catalogue;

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
 * The rows of the step, or what stands in for them. The rows are there as soon as they can be:
 * a skeleton that was seen by then fades out over them.
 */
const Content = ({ flow }: { flow: FlowProps }) => {
  const loading = flow.catalogue.status === "loading";
  const [skeleton, setSkeleton] = useState(loading);
  const [seen, setSeen] = useState(false);
  const skeletonRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  if (loading && !skeleton) {
    setSkeleton(true);
  }

  useLayoutEffect(() => {
    const waiting = skeletonRef.current;
    const come = rowsRef.current;
    const leave = () => {
      setSkeleton(false);
    };
    // Nothing has come while it loads.
    const fade = waiting && come ? takeOver(waiting, come) : null;
    if (fade) {
      setSeen(true);
    } else if (!loading) {
      leave();
    }
    fade?.addEventListener("finish", leave);
    return () => {
      fade?.removeEventListener("finish", leave);
      // Loading again, the same skeleton has to be seen.
      fade?.cancel();
    };
  }, [loading]);

  return (
    <div className="relative flow-root">
      {skeleton && (
        <Loading
          ref={skeletonRef}
          step={flow.step}
          className={cn(
            !loading && "pointer-events-none absolute inset-x-0 top-0"
          )}
        />
      )}
      {!loading && (
        <div ref={rowsRef} className={cn(seen && "waiting-seen")}>
          <Rows flow={flow} />
        </div>
      )}
    </div>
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
  // Without the names of the categories there is nothing to say yet.
  const second = sections.length > 0 ? `The first few from ${from}.` : NO_INTRO;
  const intro = first ? FIRST_INTRO : second;

  return (
    <Shell
      step={step}
      intro={catalogue.incomplete ? <Incomplete onRetry={onRetry} /> : intro}
      nav={
        <>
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
        </>
      }
      side={
        !first &&
        picked.length > 0 && (
          <Watchlist
            stocks={stocksBy(picked, catalogue.stocks)}
            onRemove={(symbol) => {
              flow.onToggleStock(symbol);
            }}
          />
        )
      }
      actions={<Actions flow={flow} />}
    >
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
    </Shell>
  );
};
