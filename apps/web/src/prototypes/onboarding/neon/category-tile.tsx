import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useId, useRef, useState } from "react";

import type { Category, Stock } from "../data";
import {
  formatAsOf,
  formatChange,
  formatIndex,
  formatPrice,
  getCategoryStocks,
} from "./format";

const INITIAL_VISIBLE = 6;

const changeToneClass = (direction: "down" | "flat" | "up"): string => {
  if (direction === "up") {
    return "text-chart-1";
  }
  if (direction === "down") {
    return "text-destructive";
  }
  return "text-muted-foreground";
};

/** Pixel-crisp checkmark shown in the dither skin. */
const PixelCheck = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 10 10"
    fill="currentColor"
    shapeRendering="crispEdges"
    className="hidden size-3.5 dither:block"
  >
    <path d="M1 5h2v2H1zM3 7h2v2H3zM5 5h2v2H5zM7 3h2v2H7zM8 1h2v2H8z" />
  </svg>
);

interface StockOptionRowProps {
  checked: boolean;
  index: number;
  onToggle: (symbol: string) => void;
  stock: Stock;
}

/**
 * Flush ledger row inside the unfolded market surface — avoids cards-inside-cards while
 * giving each stock a full 44px+ touch target, clear checked state, and tabular alignment.
 */
const StockOptionRow = ({
  checked,
  index,
  onToggle,
  stock,
}: StockOptionRowProps) => {
  const change = formatChange(stock);

  return (
    <label
      style={{ animationDelay: `${index * 16}ms` }}
      className={cn(
        "neon-stock-row group relative flex min-h-14 cursor-pointer items-center gap-3 border-b border-border/80 px-4 py-2.5 transition-colors select-none sm:px-5 sm:odd:border-r dither:border-border/50",
        "has-focus-visible:z-10 has-focus-visible:ring-3 has-focus-visible:ring-ring/60 has-focus-visible:ring-inset",
        checked
          ? "bg-accent/55 dither:bg-secondary"
          : "bg-card hover:bg-muted/55 dither:hover:bg-muted"
      )}
    >
      {checked ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-0.75 bg-primary dither:w-1"
        />
      ) : null}

      <input
        type="checkbox"
        checked={checked}
        onChange={() => {
          onToggle(stock.symbol);
        }}
        className="sr-only"
      />

      <span
        aria-hidden="true"
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-[min(var(--radius-sm),6px)] border transition-colors dither:border-2 dither:duration-75 dither:ease-[steps(2)]",
          checked
            ? "border-primary bg-primary text-primary-foreground dither:border-border"
            : "border-input bg-background text-transparent group-hover:border-foreground/50 dither:border-border dither:bg-background"
        )}
      >
        <HugeiconsIcon
          icon={Tick02Icon}
          strokeWidth={2.5}
          className="size-3.5 dither:hidden"
        />
        <PixelCheck />
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline gap-1.5">
          <span className="font-heading text-sm font-semibold tracking-tight text-foreground tabular-nums dither:font-normal dither:tracking-wide">
            {stock.symbol}
          </span>
          <span className="hidden text-[0.6875rem] text-muted-foreground sm:inline">
            {stock.exchange}
          </span>
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {stock.name}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end tabular-nums">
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
      </span>
    </label>
  );
};

export interface CategoryTileProps {
  category: Category;
  focusTriggerOnClose: boolean;
  index: number;
  isOpen: boolean;
  nextCategory: Category | null;
  onClose: () => void;
  onOpen: (id: string) => void;
  onToggleStock: (symbol: string) => void;
  pickedSet: ReadonlySet<string>;
  surfaceRef: (node: HTMLDivElement | null) => void;
  tileRef: (node: HTMLElement | null) => void;
  titleRef: (node: HTMLHeadingElement | null) => void;
}

export const CategoryTile = ({
  category,
  focusTriggerOnClose,
  index,
  isOpen,
  nextCategory,
  onClose,
  onOpen,
  onToggleStock,
  pickedSet,
  surfaceRef,
  tileRef,
  titleRef,
}: CategoryTileProps) => {
  const [showAll, setShowAll] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const articleLocalRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(isOpen);
  const headingId = useId();
  const panelId = useId();

  const stocks = getCategoryStocks(category);
  const pickedInCategory = stocks.filter(({ symbol }) => pickedSet.has(symbol));
  const pickedCount = pickedInCategory.length;
  const previewSymbols = category.symbols.slice(0, 3);
  const visibleStocks = showAll ? stocks : stocks.slice(0, INITIAL_VISIBLE);
  const remainingCount = stocks.length - INITIAL_VISIBLE;

  const setArticleRef = (node: HTMLElement | null) => {
    articleLocalRef.current = node;
    tileRef(node);
  };

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      closeRef.current?.focus({ preventScroll: true });
      const node = articleLocalRef.current;
      if (node) {
        const rect = node.getBoundingClientRect();
        const stickyTopClearance = 68;
        const bottomMargin = 80;
        if (
          rect.top < stickyTopClearance ||
          rect.top > window.innerHeight - bottomMargin
        ) {
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;
          node.scrollIntoView({
            block: "nearest",
            behavior: reduced ? "auto" : "smooth",
          });
        }
      }
    } else if (!isOpen && wasOpenRef.current && focusTriggerOnClose) {
      triggerRef.current?.focus({ preventScroll: true });
    }
    wasOpenRef.current = isOpen;
  }, [focusTriggerOnClose, isOpen]);

  if (!isOpen) {
    const hasPicks = pickedCount > 0;
    const shownPicked = pickedInCategory.slice(0, 4);
    const extraPicked = pickedCount - shownPicked.length;

    return (
      <article ref={setArticleRef} className="relative">
        <div
          ref={surfaceRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 rounded-xl transition-colors",
            hasPicks
              ? "bg-card ring-1 ring-primary/45 dither:border-2 dither:border-border dither:bg-card dither:ring-0"
              : "bg-card ring-1 ring-border dither:border-2 dither:border-border dither:bg-card dither:ring-0"
          )}
        />
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={false}
          aria-controls={panelId}
          onClick={() => {
            onOpen(category.id);
          }}
          className={cn(
            "neon-tile-btn group relative flex min-h-20 w-full flex-col justify-between gap-2 rounded-xl px-4 py-3.5 text-left transition-colors outline-none",
            "hover:bg-accent/35 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px",
            "dither:hover:bg-muted/70"
          )}
        >
          {hasPicks ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-primary dither:inset-y-1.5 dither:left-1 dither:w-1 dither:rounded-none"
            />
          ) : null}

          <div className="flex w-full items-baseline justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="w-5 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                {formatIndex(index)}
              </span>
              <h2
                ref={titleRef}
                id={headingId}
                className="font-heading text-base leading-snug font-semibold tracking-tight text-foreground dither:font-normal dither:tracking-wide dither:uppercase"
              >
                {category.name}
              </h2>
            </div>

            {hasPicks ? (
              <span className="shrink-0 rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground tabular-nums dither:border dither:border-border">
                {pickedCount} picked
              </span>
            ) : (
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {stocks.length}
              </span>
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-2 pl-7 text-xs">
            <span
              className={cn(
                "truncate tabular-nums",
                hasPicks
                  ? "font-medium text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {hasPicks
                ? `${shownPicked.map(({ symbol }) => symbol).join(" · ")}${extraPicked > 0 ? ` +${extraPicked}` : ""}`
                : previewSymbols.join(" · ")}
            </span>
            <span
              aria-hidden="true"
              className="shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground dither:duration-75 dither:ease-[steps(2)]"
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                className="size-4"
              />
            </span>
          </div>
        </button>
      </article>
    );
  }

  return (
    <article
      ref={setArticleRef}
      id={panelId}
      aria-labelledby={headingId}
      className="relative col-span-full scroll-mt-18"
    >
      {/* Dedicated morphing backing surface so FLIP scaling never distorts inner typography. */}
      <div
        ref={surfaceRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl bg-card shadow-md ring-2 ring-primary/30 dither:border-2 dither:border-border dither:shadow-none dither:ring-0"
      />

      <div className="relative overflow-hidden rounded-xl dither:border-2 dither:border-border">
        {/* Expanded market header: title first (no eyebrow), dither ramp along lower edge. */}
        <header className="neon-dither-bar relative flex items-start justify-between gap-3 border-b border-border bg-accent/40 px-4 py-3.5 sm:px-5 dither:dither-shade dither:border-b-2 dither:border-border dither:bg-primary dither:text-primary-foreground">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="w-5 shrink-0 text-xs font-medium text-muted-foreground tabular-nums dither:text-primary-foreground/85">
                {formatIndex(index)}
              </span>
              <h2
                ref={titleRef}
                id={headingId}
                className="font-heading text-lg leading-tight font-semibold tracking-tight text-foreground sm:text-xl dither:font-normal dither:tracking-wide dither:text-primary-foreground dither:uppercase"
              >
                {category.name}
              </h2>
            </div>
            <p className="pl-7 text-xs text-muted-foreground tabular-nums dither:text-primary-foreground/85">
              As of {formatAsOf(category.asOf)} · {visibleStocks.length} of{" "}
              {stocks.length}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pickedCount > 0 ? (
              <span className="hidden rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground tabular-nums sm:inline-flex dither:border dither:border-primary-foreground/40 dither:bg-primary-foreground dither:text-primary">
                {pickedCount} picked
              </span>
            ) : null}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={`Close ${category.name}`}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors",
                "hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                "dither:border-2 dither:border-primary-foreground/60 dither:bg-primary dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:text-primary-foreground dither:uppercase dither:hover:bg-primary-foreground dither:hover:text-primary"
              )}
            >
              <span className="hidden sm:inline">Close</span>
              <HugeiconsIcon
                icon={Cancel01Icon}
                strokeWidth={2}
                className="size-4"
              />
            </button>
          </div>
        </header>

        {/* Seamless hairline stock ledger (no cards-inside-cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2">
          {visibleStocks.map((stock, rowIndex) => (
            <StockOptionRow
              key={stock.symbol}
              stock={stock}
              index={rowIndex}
              checked={pickedSet.has(stock.symbol)}
              onToggle={onToggleStock}
            />
          ))}
        </div>

        {/* Inline footer: expand remaining stocks + move seamlessly to next market */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/25 px-3 py-2.5 sm:px-4 dither:bg-card">
          {remainingCount > 0 ? (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => {
                setShowAll((prev) => !prev);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
            >
              <HugeiconsIcon
                icon={showAll ? ArrowUp01Icon : ArrowDown01Icon}
                strokeWidth={2}
                className="size-4"
              />
              {showAll ? "Show top 6" : `Show ${remainingCount} more`}
            </button>
          ) : (
            <span />
          )}

          {nextCategory ? (
            <button
              type="button"
              onClick={() => {
                onOpen(nextCategory.id);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-secondary px-3.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:border-2 dither:border-border dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
            >
              <span className="max-w-44 truncate sm:max-w-none">
                Next: {nextCategory.name}
              </span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                className="size-4 shrink-0"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-secondary px-3.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:border-2 dither:border-border dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
            >
              <span>Close {category.name}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
