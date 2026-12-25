import { Link } from "@tanstack/react-router";
import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";
import { SearchButton } from "@/features/search/button";
import { StockPane } from "@/features/stock/pane";
import { OPEN_STOCK_ID, RANGE_NAMES } from "@/features/stock/view";
import { toneOf } from "@/lib/stocks/figures";

import { headlineOf } from "./headline";
import type { PageProps } from "./page";
import { Row } from "./row";

const LIST_ID = "your-stocks";

/** Seen only with the keyboard: past what is between here and there. */
const Skip = ({ children, to }: { children: string; to: string }) => (
  <button
    type="button"
    onClick={() => {
      document.querySelector<HTMLElement>(`#${to}`)?.focus();
    }}
    className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-20 focus-visible:left-10 focus-visible:z-20 focus-visible:rounded-lg focus-visible:bg-foreground focus-visible:px-4 focus-visible:py-2 focus-visible:text-background"
  >
    {children}
  </button>
);

/**
 * The watchlist on a large window: the search and the list down the left, and beside them one
 * stock with the room to read it. The search and the stock stay in place while the list scrolls.
 */
export const Desktop = ({
  chosen,
  coverRef,
  headingRef,
  holdings: { detail, incomplete, near, observe, onRetry, overall, stocks },
  onChoose,
  onView,
  view,
}: PageProps) => (
  <main className="grid min-h-svh w-full grid-cols-[clamp(24rem,31vw,29rem)_minmax(0,1fr)] grid-rows-[auto_1fr]">
    {/* Over both rows, so that it can stay at the top for as long as there is a list. */}
    <div
      ref={coverRef}
      className="sticky top-0 z-10 col-start-1 row-span-2 row-start-1 self-start bg-background pt-6 pr-6 pb-3 pl-10 max-xl:pl-6"
    >
      <SearchButton />
    </div>
    <header className="col-start-1 row-start-1 pt-24 pr-3 pb-5 pl-10 max-xl:pl-6">
      {stocks.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground">{RANGE_NAMES["1D"]}</p>
          <Link
            to="/getting-started/$step"
            params={{ step: "stocks" }}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "-my-2 h-11 px-2 text-base font-medium"
            )}
          >
            Edit
          </Link>
        </div>
      )}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance outline-hidden"
      >
        {stocks.length === 0
          ? "Nothing on your watchlist yet"
          : headlineOf(overall)}
      </h1>
      {overall && (
        <p className="mt-2 text-muted-foreground">
          <span
            className={cn(
              "mr-2 text-2xl font-medium tabular-nums",
              toneOf(overall)
            )}
          >
            {overall.text}
          </span>
          {stocks.length > 1 && "on average"}
        </p>
      )}
    </header>

    {/* The stock comes before the list, so that the keyboard reaches its chart without going
        through every row. From there and back, each can be skipped. */}
    {detail && stocks.length > 0 && (
      <Skip to={LIST_ID}>Skip to your stocks</Skip>
    )}
    {detail && (
      <StockPane
        holding={detail}
        incomplete={incomplete}
        onRetry={onRetry}
        onView={onView}
        view={view}
        className="sticky top-0 col-start-2 row-span-2 row-start-1 self-start border-l bg-card"
      />
    )}

    <section
      id={LIST_ID}
      tabIndex={-1}
      aria-label="Your stocks"
      className="col-start-1 row-start-2 min-w-0 rounded-lg pr-3 pb-10 pl-7 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset max-xl:pl-3"
    >
      {detail && stocks.length > 0 && (
        <Skip to={OPEN_STOCK_ID}>Skip to the chart</Skip>
      )}
      <ul className="flex flex-col gap-0.5">
        {stocks.map((holding) => (
          <Row
            key={holding.symbol}
            {...holding}
            kind={view.chart}
            chosen={holding.symbol === chosen}
            near={near.has(holding.symbol)}
            observe={observe}
            onChoose={onChoose}
            stale={holding.range !== view.range}
          />
        ))}
      </ul>
      {stocks.length < 2 && (
        <Link
          to="/getting-started/$step"
          // The stocks come from the categories, and there may be none yet.
          params={{ step: stocks.length === 0 ? "categories" : "stocks" }}
          className="mt-3 ml-3 inline-block rounded-sm text-muted-foreground underline underline-offset-4 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {stocks.length === 0 ? "Pick some stocks" : "Add more stocks"}
        </Link>
      )}
    </section>
  </main>
);
