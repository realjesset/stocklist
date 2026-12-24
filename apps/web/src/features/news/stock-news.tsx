import { useId, useMemo } from "react";

import type { Day, Story } from "./feed";
import { Stories } from "./stories";
import { Headline, Summary } from "./story";

/** Whose it is and when it came out: the time today, and the day before that. */
const sourceOf = ({ name }: Day, { link, time }: Story) =>
  [link?.site, name === "Today" ? time : name]
    .filter((part) => part !== undefined)
    .join(" · ");

/** The news about one stock, under its chart. */
export const StockNews = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const heading = useId();
  const symbols = useMemo(() => [symbol], [symbol]);

  return (
    <section aria-labelledby={heading} className={className}>
      <h3 id={heading} className="font-heading text-lg font-semibold">
        News about {symbol}
      </h3>
      <Stories
        symbols={symbols}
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
};
