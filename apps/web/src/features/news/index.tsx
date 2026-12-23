import { useId } from "react";

import { EmptyWatchlist } from "@/components/empty-watchlist";
import { StockLogo } from "@/components/stock-logo";
import { Button } from "@/components/ui/button";
import { Bar, Wave } from "@/components/waiting";
import { useWatchlist } from "@/lib/watchlist/store";

import { useFeed } from "./feed";
import type { Day, Story } from "./feed";

const StoryRow = ({
  story: { headline, link, summary, symbols, time },
}: {
  story: Story;
}) => {
  const [first] = symbols;

  return (
    <li className="relative flex gap-3 border-b py-4 last:border-b-0">
      {first !== undefined && <StockLogo symbol={first} className="size-10" />}
      <article className="min-w-0 flex-1">
        <p className="flex justify-between gap-3 text-sm text-muted-foreground">
          <span className="min-w-0 truncate font-medium">
            {symbols.join(", ")}
          </span>
          <span className="shrink-0 tabular-nums">{time}</span>
        </p>
        <h3 className="mt-0.5 font-heading text-lg leading-snug font-medium text-pretty dither:text-base dither:font-normal">
          {link ? (
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              // The whole row opens it.
              className="underline-offset-4 outline-hidden after:absolute after:inset-0 after:rounded-lg hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
            >
              {headline}
            </a>
          ) : (
            headline
          )}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {summary}
        </p>
        {link && (
          <p className="mt-1.5 truncate text-xs text-muted-foreground">
            {link.site}
          </p>
        )}
      </article>
    </li>
  );
};

const DayBlock = ({ day: { name, stories } }: { day: Day }) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      {/* It stays at the top until the last of its stories has gone by. */}
      <h2
        id={headingId}
        className="sticky top-0 z-10 bg-background py-2 font-heading font-semibold dither:font-normal"
      >
        {name}
      </h2>
      <ul>
        {stories.map((story) => (
          <StoryRow key={story.id} story={story} />
        ))}
      </ul>
    </section>
  );
};

const WAITING_ROWS = ["first", "second", "third", "fourth", "fifth"];

const Waiting = () => (
  <output className="block">
    <span className="sr-only">Loading the news</span>
    {WAITING_ROWS.map((row) => (
      <Wave key={row} className="flex gap-3 border-b py-4">
        <Bar late className="size-10 shrink-0 rounded-xl" />
        <span className="grid flex-1 gap-2">
          <Bar late className="w-16" />
          <Bar late className="w-full" />
          <Bar late className="w-2/3" />
        </span>
      </Wave>
    ))}
  </output>
);

const Feed = ({ symbols }: { symbols: readonly string[] }) => {
  const {
    days,
    failed,
    hasMore,
    loadingMore,
    moreFailed,
    onMore,
    onRetry,
    outdated,
  } = useFeed(symbols);

  if (failed) {
    return (
      <div role="alert" className="flex flex-col items-start gap-4 py-8">
        <p className="font-heading text-xl">The news did not load.</p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (days === undefined) {
    return <Waiting />;
  }
  if (days.length === 0) {
    return (
      <p className="py-8 text-muted-foreground">
        Nothing about your stocks in the past week.
      </p>
    );
  }
  return (
    <>
      {outdated && (
        <output className="block py-1 text-sm text-muted-foreground">
          The latest news did not load.{" "}
          <button
            type="button"
            onClick={onRetry}
            className="rounded-sm text-foreground underline underline-offset-4 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Try again
          </button>
        </output>
      )}
      {days.map((day) => (
        <DayBlock key={day.name} day={day} />
      ))}
      {moreFailed && (
        <p role="alert" className="pt-4 text-sm text-muted-foreground">
          The rest did not load.
        </p>
      )}
      {hasMore && (
        <Button
          variant="outline"
          aria-disabled={loadingMore}
          onClick={() => {
            if (!loadingMore) {
              onMore();
            }
          }}
          className="mt-4 h-11 w-full aria-disabled:opacity-50"
        >
          {loadingMore ? "Loading" : "Show more"}
        </Button>
      )}
    </>
  );
};

/** The news about everything on the watchlist, in one list. */
export const News = () => {
  const { symbols } = useWatchlist();

  if (symbols.length === 0) {
    return <EmptyWatchlist />;
  }
  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-3 pb-28 lg:pt-8">
      <h1 className="font-heading text-[min(1.75rem,8vw)] leading-tight font-semibold tracking-tight dither:text-[min(1.5rem,6vw)] dither:font-normal dither:tracking-normal">
        News
      </h1>
      <p className="pb-2 text-sm text-muted-foreground">
        About the stocks on your watchlist
      </p>
      <Feed symbols={symbols} />
    </main>
  );
};
