import { CATEGORIES, changeOf, stocksIn } from "../data";
import type { Category, Stock } from "../data";

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export interface FormattedChange {
  direction: "down" | "flat" | "up";
  label: string;
}

export const formatPrice = (price: number | null): string => {
  if (price === null) {
    return "—";
  }
  return priceFormatter.format(price);
};

export const formatChange = (stock: Stock): FormattedChange => {
  const ratio = changeOf(stock);
  if (ratio === null) {
    return { direction: "flat", label: "—" };
  }
  const pct = ratio * 100;
  if (Math.abs(pct) < 0.005) {
    return { direction: "flat", label: "0.00%" };
  }
  if (pct > 0) {
    return { direction: "up", label: `+${pct.toFixed(2)}%` };
  }
  return { direction: "down", label: `-${Math.abs(pct).toFixed(2)}%` };
};

export const formatAsOf = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dateFormatter.format(parsed);
};

export const formatIndex = (index: number): string =>
  String(index + 1).padStart(2, "0");

/** Precomputed lookup maps from the static category fixture. */
const buildIndexes = () => {
  const stocksMap = new Map<string, Stock>();
  const categoryNamesMap = new Map<string, string[]>();
  const categoryStocksMap = new Map<string, readonly Stock[]>();

  for (const category of CATEGORIES) {
    const list = stocksIn(category);
    categoryStocksMap.set(category.id, list);
    for (const stock of list) {
      if (!stocksMap.has(stock.symbol)) {
        stocksMap.set(stock.symbol, stock);
      }
      const existing = categoryNamesMap.get(stock.symbol);
      if (existing) {
        existing.push(category.name);
      } else {
        categoryNamesMap.set(stock.symbol, [category.name]);
      }
    }
  }

  return { stocksMap, categoryNamesMap, categoryStocksMap };
};

const { categoryNamesMap, categoryStocksMap, stocksMap } = buildIndexes();

export const getStock = (symbol: string): Stock | undefined =>
  stocksMap.get(symbol);

export const getCategoryStocks = (category: Category): readonly Stock[] =>
  categoryStocksMap.get(category.id) ?? [];

export const getStockCategories = (symbol: string): readonly string[] =>
  categoryNamesMap.get(symbol) ?? [];
