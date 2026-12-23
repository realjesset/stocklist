import { Link } from "@tanstack/react-router";
import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";
import type { Move } from "@/lib/stocks/figures";

/* What the page says, on a window of any size. */

const HEADLINES: Record<Move["dir"], string> = {
  down: "Your watchlist is down",
  flat: "Your watchlist is flat",
  up: "Your watchlist is up",
};

export const headlineOf = (overall: Move | undefined) =>
  overall ? HEADLINES[overall.dir] : "Your watchlist";

/** In place of a chart that is on its way. It shows only if the wait is longer than a moment. */
export const ChartWait = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className="waiting-late place-self-center">
    <span
      className={cn(
        "block size-4 animate-spin rounded-full border-2 border-muted-foreground/60 border-t-transparent motion-reduce:animate-none",
        className
      )}
    />
  </span>
);

/** Some prices, names or charts are missing. The rest is there. */
export const Incomplete = ({ onRetry }: { onRetry: () => void }) => (
  <output className="block py-1 text-sm text-muted-foreground">
    Some prices or charts did not load.{" "}
    <button
      type="button"
      onClick={onRetry}
      className="rounded-sm text-foreground underline underline-offset-4 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      Try again
    </button>
  </output>
);

/** In place of the page while nothing is on the watchlist. */
export const Empty = () => (
  <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
    <h1 className="font-heading text-3xl leading-tight font-semibold text-balance dither:font-normal">
      Nothing on your watchlist yet
    </h1>
    <Link
      to="/getting-started/$step"
      params={{ step: "categories" }}
      className={buttonVariants({ size: "lg" })}
    >
      Pick some stocks
    </Link>
  </main>
);
