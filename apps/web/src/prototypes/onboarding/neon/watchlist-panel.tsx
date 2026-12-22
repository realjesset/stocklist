import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";

import { formatChange, formatPrice, getStock } from "./format";

export interface LastPickEvent {
  seq: number;
  symbol: string;
}

interface WatchlistPanelProps {
  lastPick: LastPickEvent | null;
  onContinue: () => void;
  onRemove: (symbol: string) => void;
  onSkip: () => void;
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

/**
 * Desktop sticky Watchlist Slip (right column, capped clear of the bottom-right ThemeSwitcher).
 */
export const DesktopWatchlistSlip = ({
  lastPick,
  onContinue,
  onRemove,
  onSkip,
  pickedSymbols,
}: WatchlistPanelProps) => {
  const count = pickedSymbols.length;

  return (
    <aside
      aria-label="Your watchlist"
      className="hidden lg:sticky lg:top-6 lg:flex lg:max-h-[calc(var(--screen)-7rem)] lg:flex-col lg:overflow-hidden lg:rounded-xl lg:bg-card lg:ring-1 lg:ring-border dither:lg:border-2 dither:lg:border-border dither:lg:ring-0"
    >
      <div className="flex items-baseline justify-between gap-2 border-b border-border px-5 py-4 dither:border-b-2">
        <h2 className="font-heading text-base font-semibold tracking-tight text-foreground dither:font-normal dither:tracking-wide dither:uppercase">
          Watchlist
        </h2>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {count === 1 ? "1 stock" : `${count} stocks`}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {count === 0 ? (
          <div className="flex flex-col gap-2 px-2 py-6 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">No stocks picked yet</p>
            <p className="leading-relaxed">
              Open any market on the left to pick stocks in place. If you skip,
              your watchlist starts empty and you can add stocks later.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-1">
            {pickedSymbols.map((symbol) => {
              const stock = getStock(symbol);
              if (!stock) {
                return null;
              }
              const change = formatChange(stock);
              const isFresh = lastPick?.symbol === symbol;

              return (
                <li
                  key={symbol}
                  className={cn(
                    "neon-pick-enter flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors",
                    isFresh ? "bg-accent/55" : "hover:bg-muted/60"
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-heading text-sm font-semibold tracking-tight text-foreground tabular-nums dither:font-normal dither:tracking-wide">
                      {stock.symbol}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {stock.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 flex-col items-end tabular-nums">
                    <span className="text-xs font-medium text-foreground">
                      {formatPrice(stock.price)}
                    </span>
                    <span
                      className={cn(
                        "text-[0.6875rem] font-medium",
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
                    className="-mr-1.5 grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      strokeWidth={2}
                      className="size-4"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-border bg-muted/30 p-4 dither:border-t-2 dither:bg-card">
        {count > 0 ? (
          <>
            <Button
              type="button"
              size="lg"
              onClick={onContinue}
              className="w-full"
            >
              Review watchlist ({count})
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                data-icon="inline-end"
              />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSkip}
              className="w-full text-muted-foreground"
            >
              Skip and start empty
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onSkip}
            className="w-full"
          >
            Skip for now
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              strokeWidth={2}
              data-icon="inline-end"
            />
          </Button>
        )}
      </div>
    </aside>
  );
};

interface MobileStickyBarProps {
  backLabel: string;
  lastPick?: LastPickEvent | null;
  onBack: () => void;
  onPrimary: () => void;
  primaryLabel: string;
  primaryVariant: "default" | "outline";
}

/**
 * Sticky top navigation and action bar for mobile (< lg).
 * Keeps the primary next action always visible without competing with the fixed bottom-right
 * ThemeSwitcher or obscuring expanded stock rows.
 */
export const MobileStickyBar = ({
  backLabel,
  lastPick = null,
  onBack,
  onPrimary,
  primaryLabel,
  primaryVariant,
}: MobileStickyBarProps) => (
  <div className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs lg:hidden dither:border-b-2 dither:bg-background dither:backdrop-blur-none">
    <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
      >
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          strokeWidth={2}
          className="size-4"
        />
        <span>{backLabel}</span>
      </button>

      <div className="flex min-w-0 items-center gap-2">
        {lastPick ? (
          <span
            key={lastPick.seq}
            aria-hidden="true"
            className="neon-bar-flash shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums dither:border dither:border-border"
          >
            +{lastPick.symbol}
          </span>
        ) : null}

        <Button
          type="button"
          variant={primaryVariant}
          size="default"
          onClick={onPrimary}
          className="h-11 shrink-0 px-3.5 text-sm"
        >
          <span>{primaryLabel}</span>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            data-icon="inline-end"
            className="size-4"
          />
        </Button>
      </div>
    </div>
  </div>
);
