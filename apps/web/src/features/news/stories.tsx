import { cn } from "cn";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Bar, Wave } from "@/components/waiting";

import { useFeed } from "./feed";
import type { Day } from "./feed";

const WAITING_ROWS = ["first", "second", "third", "fourth", "fifth"];

const Waiting = ({
  most,
  withLogos,
}: {
  most: number | undefined;
  withLogos: boolean;
}) => (
  <output className="block">
    <span className="sr-only">Loading the news</span>
    {WAITING_ROWS.slice(0, most).map((row) => (
      <Wave key={row} className="flex gap-3 border-b py-4">
        {withLogos && <Bar late className="size-10 shrink-0 rounded-xl" />}
        <span className="grid flex-1 gap-2">
          <Bar late className="w-16" />
          <Bar late className="w-full" />
          <Bar late className="w-2/3" />
        </span>
      </Wave>
    ))}
  </output>
);

/** The news about these stocks, or why there is none to show. How a day looks is up to the page. */
export const Stories = ({
  children,
  className,
  empty,
  most,
  symbols,
  withLogos = false,
}: {
  children: (days: readonly Day[]) => ReactNode;
  className?: string;
  /** What it says when nothing was written about them. */
  empty: string;
  /** Only the newest few, with no way to more. */
  most?: number;
  /** The same array for as long as they are the same stocks. */
  symbols: readonly string[];
  /** Its rows start with a logo: so do those that stand in for them. */
  withLogos?: boolean;
}) => {
  const {
    days,
    failed,
    hasMore,
    loadingMore,
    moreFailed,
    onMore,
    onRetry,
    outdated,
  } = useFeed(symbols, most);

  if (failed) {
    return (
      <div
        role="alert"
        className={cn("flex flex-col items-start gap-4 py-8", className)}
      >
        <p className="font-heading text-xl">The news did not load.</p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (days === undefined) {
    return <Waiting most={most} withLogos={withLogos} />;
  }
  if (days.length === 0) {
    return (
      <p className={cn("py-8 text-muted-foreground", className)}>{empty}</p>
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
      {children(days)}
      {moreFailed && (
        <p role="alert" className="pt-4 text-sm text-muted-foreground">
          The rest did not load.
        </p>
      )}
      {hasMore && most === undefined && (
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
