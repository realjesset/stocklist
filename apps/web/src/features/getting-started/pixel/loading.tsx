import { cn } from "cn";

import { useWatchlist } from "@/lib/watchlist/store";

import type { Step } from "../flow";
import { categoryGrid, categoryPlace, stockGrid } from "./grid";

const CATEGORIES = 10;
/** A category's plate and the keys beside it. Fewer make up two rows on small windows. */
const IN_A_ROW = 9;

const blanks = (count: number) => Array.from({ length: count }, (_, at) => at);

/** A key that has not come up yet. */
const BlankKey = ({ className }: { className?: string }) => (
  <li className={className}>
    <span className="block aspect-square rounded-lg border-2 border-dashed border-muted-foreground/40" />
  </li>
);

/** Where the keys will be. It is only seen when they take longer than a moment. */
export const Loading = ({ step }: { step: Step }) => {
  const chosen = useWatchlist().categories.length;

  return (
    <div
      className={cn(
        "flex animate-in flex-col gap-3 pt-5 delay-200 duration-200 ease-[steps(3,end)] fill-mode-backwards fade-in",
        step === "categories" ? "lg:my-auto lg:py-6" : "lg:pt-6"
      )}
    >
      <output className="sr-only">Loading</output>
      {step === "categories" ? (
        <ul aria-hidden="true" className={categoryGrid}>
          {blanks(CATEGORIES).map((at) => (
            <BlankKey key={at} className={categoryPlace} />
          ))}
        </ul>
      ) : (
        blanks(chosen).map((row) => (
          <ul key={row} aria-hidden="true" className={cn("mb-9", stockGrid)}>
            {blanks(IN_A_ROW).map((at) => (
              <BlankKey
                key={at}
                className="max-lg:nth-[n+9]:hidden max-sm:nth-[n+7]:hidden"
              />
            ))}
          </ul>
        ))
      )}
    </div>
  );
};
