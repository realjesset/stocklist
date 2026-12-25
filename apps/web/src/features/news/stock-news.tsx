import { memo, useId, useMemo } from "react";

import { useWide } from "@/lib/wide";

import type { Day, Story } from "./feed";
import { Stories } from "./stories";
import { Headline, Summary } from "./story";

/** On a phone, it is the end of a page about something else. */
const MOST_ON_PHONE = 3;

/** Whose it is and when it came out: the time today, and the day before that. */
const sourceOf = ({ isToday, name }: Day, { link, time }: Story) =>
  [link?.site, isToday ? time : name]
    .filter((part) => part !== undefined)
    .join(" · ");

/** The news about one stock, under its chart. It is not drawn again for every trade. */
export const StockNews = memo(
  ({
    className,
    symbol,
    waits = false,
  }: {
    className?: string;
    symbol: string;
    /** Not to be asked for yet: whoever goes through a list may be past the stock at once. */
    waits?: boolean;
  }) => {
    const heading = useId();
    const wide = useWide();
    const symbols = useMemo(() => (waits ? [] : [symbol]), [symbol, waits]);

    return (
      <section aria-labelledby={heading} className={className}>
        <h3 id={heading} className="font-heading text-lg font-semibold">
          News about {symbol}
        </h3>
        <Stories
          symbols={symbols}
          most={wide ? undefined : MOST_ON_PHONE}
          empty={`A quiet week. Nothing about ${symbol} in the past seven days.`}
          className="py-2"
        >
          {(days) => (
            <ul>
              {days.flatMap((day) =>
                day.stories.map((story) => (
                  <li
                    key={story.id}
                    className="relative border-b py-3.5 last:border-b-0"
                  >
                    <article>
                      <Headline as="h4" story={story} />
                      <Summary story={story} />
                      <p className="mt-1.5 truncate text-xs text-muted-foreground">
                        {sourceOf(day, story)}
                      </p>
                    </article>
                  </li>
                ))
              )}
            </ul>
          )}
        </Stories>
      </section>
    );
  }
);
StockNews.displayName = "StockNews";
