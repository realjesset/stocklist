import { useId } from "react";

import { EmptyWatchlist } from "@/components/empty-watchlist";
import { StockLogo } from "@/components/stock-logo";
import { ToWatchlist } from "@/components/to-watchlist";
import { useWatchlist } from "@/lib/watchlist/store";

import type { Day, Story } from "./feed";
import { Stories } from "./stories";
import { Headline, Summary } from "./story";

const StoryRow = ({ story }: { story: Story }) => {
  const { link, symbols, time } = story;
  const [first] = symbols;

  return (
    <li className="relative flex gap-3 border-b py-4 last:border-b-0">
      {first !== undefined && <StockLogo symbol={first} className="size-10" />}
      <article className="min-w-0 flex-1">
        <p className="mb-0.5 flex justify-between gap-3 text-sm text-muted-foreground">
          <span className="min-w-0 truncate font-medium">
            {symbols.join(", ")}
          </span>
          <span className="shrink-0 tabular-nums">{time}</span>
        </p>
        <Headline as="h3" story={story} />
        <Summary story={story} />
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
        className="sticky top-[env(safe-area-inset-top)] z-10 bg-background py-2 font-heading font-semibold"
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

/** The news about everything on the watchlist, in one list. */
export const News = () => {
  const { symbols } = useWatchlist();

  if (symbols.length === 0) {
    return <EmptyWatchlist />;
  }
  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pt-8">
      <ToWatchlist />
      <h1 className="font-heading text-[min(1.75rem,8vw)] leading-tight font-semibold tracking-tight">
        News
      </h1>
      <p className="pb-2 text-sm text-muted-foreground">
        About the stocks on your watchlist
      </p>
      <Stories
        symbols={symbols}
        empty="Nothing about your stocks in the past week."
        withLogos
      >
        {(days) => days.map((day) => <DayBlock key={day.name} day={day} />)}
      </Stories>
    </main>
  );
};
