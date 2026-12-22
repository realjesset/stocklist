import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

import {
  formatChange,
  formatPrice,
  getStock,
  getStockCategories,
} from "./format";
import { MobileStickyBar } from "./watchlist-panel";

interface ReviewStepProps {
  onBack: () => void;
  onFinish: (symbols: string[]) => void;
  onRemove: (symbol: string) => void;
  pickedSymbols: readonly string[];
}

const changeToneClass = (direction: "down" | "flat" | "up"): string => {
  if (direction === "up") {
    return "text-chart-1";
  }
  if (direction === "down") {
    return "text-destructive";
  }
  return "text-muted-foreground";
};

export const ReviewStep = ({
  onBack,
  onFinish,
  onRemove,
  pickedSymbols,
}: ReviewStepProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const count = pickedSymbols.length;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const handleFinish = () => {
    onFinish([...pickedSymbols]);
  };

  return (
    <div className="w-full">
      <MobileStickyBar
        backLabel="Markets"
        onBack={onBack}
        primaryLabel={count > 0 ? `Create (${count})` : "Start empty"}
        primaryVariant={count > 0 ? "default" : "outline"}
        onPrimary={handleFinish}
      />

      <div className="neon-step-enter mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-24">
        <div className="hidden items-center justify-between gap-3 lg:flex">
          <button
            type="button"
            onClick={onBack}
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              strokeWidth={2}
              className="size-4"
            />
            Back to markets
          </button>

          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            Review
          </span>
        </div>

        <header className="flex flex-col gap-1.5">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-2xl leading-tight font-semibold tracking-tight text-foreground outline-none sm:text-3xl dither:font-normal dither:tracking-wide dither:uppercase"
          >
            {count > 0 ? "Your watchlist" : "Watchlist is empty"}
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            {count > 0
              ? `${count === 1 ? "1 stock" : `${count} stocks`} ready to follow. Go back to add more without losing these picks.`
              : "You removed every stock. Go back to pick from markets, or continue with an empty watchlist and add stocks later."}
          </p>
        </header>

        {count > 0 ? (
          <section
            aria-label="Selected stocks"
            className="overflow-hidden rounded-xl bg-card ring-1 ring-border dither:border-2 dither:border-border dither:ring-0"
          >
            <ul className="divide-y divide-border dither:divide-y-2">
              {pickedSymbols.map((symbol) => {
                const stock = getStock(symbol);
                if (!stock) {
                  return null;
                }
                const change = formatChange(stock);
                const markets = getStockCategories(symbol);

                return (
                  <li
                    key={symbol}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-heading text-base font-semibold tracking-tight text-foreground tabular-nums dither:font-normal dither:tracking-wide">
                          {stock.symbol}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {stock.exchange}
                        </span>
                      </div>
                      <span className="truncate text-sm text-foreground/85">
                        {stock.name}
                      </span>
                      {markets.length > 0 ? (
                        <span className="truncate text-xs text-muted-foreground">
                          {markets.join(" · ")}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                      <div className="flex flex-col items-end tabular-nums">
                        <span className="text-sm font-medium text-foreground">
                          {formatPrice(stock.price)}
                        </span>
                        <span
                          className={cn(
                            "text-xs font-medium",
                            changeToneClass(change.direction)
                          )}
                        >
                          {change.label}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onRemove(symbol);
                        }}
                        aria-label={`Remove ${stock.symbol} from watchlist`}
                        className="-mr-1.5 grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <HugeiconsIcon
                          icon={Cancel01Icon}
                          strokeWidth={2}
                          className="size-4"
                        />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-card/60 px-5 py-8 text-sm text-muted-foreground dither:border-2 dither:border-solid">
            No stocks on your watchlist yet. Go back to pick stocks now or start
            with an empty list and add them later.
          </div>
        )}

        {/* Inline actions clear of the bottom-right ThemeSwitcher on both mobile and desktop */}
        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:gap-3">
          {count > 0 ? (
            <>
              <Button
                type="button"
                size="lg"
                onClick={handleFinish}
                className="w-full sm:w-auto"
              >
                Create watchlist ({count})
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  data-icon="inline-end"
                />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onBack}
                className="w-full sm:w-auto"
              >
                Back to markets
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="lg"
                onClick={onBack}
                className="w-full sm:w-auto"
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Back to markets
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleFinish}
                className="w-full sm:w-auto"
              >
                Continue with empty watchlist
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
