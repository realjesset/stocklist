/*
 * The class lists that a row and what stands in for it while it loads both need: one list, so
 * that what waits is the size of what comes. Only text in here: the skeleton is in the main
 * bundle, and must not bring the rows with it.
 */

/** A row that can be picked, and the box at its start. */
export const pickRow =
  "relative -mx-3 flex min-h-14 items-center gap-3 rounded-lg px-3 py-2";
export const pickBox = "size-6 shrink-0 rounded-md border-2";

/** The two lines of a row, beside whatever is at its end. */
export const rowText = "min-w-0 flex-1";

export const categoryPick = "min-w-0 flex-1 lg:-mx-4 lg:px-4";
export const nameClass =
  "font-heading text-lg leading-tight font-medium sm:text-xl lg:text-[1.625rem]";
export const insideClass =
  "mt-0.5 block truncate text-xs text-muted-foreground lg:mt-1 lg:text-sm";

export const stockPick = "min-w-0 flex-1";
export const symbolClass = "font-heading text-lg leading-tight font-semibold";
export const companyClass =
  "mt-0.5 block truncate text-sm text-muted-foreground";
export const figures = "shrink-0 text-right tabular-nums";
export const priceClass = "block leading-tight font-medium";
export const changeClass = "mt-0.5 block text-sm";

/**
 * Stays at the top of the window until the last of its stocks has gone by. It is as wide as the
 * fill of a picked row, which would show beside it otherwise; the line under it is not.
 */
export const headingRow =
  "sticky top-0 z-10 -mx-3 flex min-h-14 items-center justify-between gap-3 bg-background px-3 pb-2 after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-border lg:min-h-21 lg:pt-3";
export const stockList = "mt-1 grid grid-cols-1 gap-0.5";
/** The list of the only section, which has the full width. */
export const stockColumns = "sm:grid-cols-2 sm:gap-x-10 lg:gap-x-12";
export const moreRow =
  "-mx-3 mt-0.5 flex min-h-11 items-center px-3 pl-12 text-sm font-medium";

/** How a category did: a block of three lines, for large windows only. */
export const performanceBlock =
  "hidden w-36 shrink-0 flex-col gap-1.5 text-xs text-muted-foreground tabular-nums lg:flex";
export const performanceTop = "flex items-baseline justify-between";
export const averageClass = "font-heading text-lg leading-none font-semibold";
export const performanceBar = "flex h-1.5 gap-0.5";
export const performanceCounts = "flex justify-between";
