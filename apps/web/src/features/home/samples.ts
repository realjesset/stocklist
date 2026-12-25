/*
 * What the phone on the first page shows. None of its figures are real: the page asks the API
 * for nothing, and looks alive on a Sunday too. Only the logos of the companies are fetched
 * (sample-logo.tsx). SAMPLES float on its watchlist, and the others are there to be found. Two
 * of the stocks are down over every range, so that the waterline, which the page goes on with,
 * stays where it is.
 */

export const SPANS = [
  { id: "day", label: "Day", name: "today" },
  { id: "week", label: "Week", name: "this week" },
  { id: "month", label: "Month", name: "this month" },
] as const;

export type Span = (typeof SPANS)[number]["id"];

export interface Sample {
  /** Only on what is not a stock at all: what it says about itself. */
  joke?: string;
  changes: Readonly<Record<Span, number>>;
  name: string;
  price: number;
  symbol: string;
}

export const SAMPLES: readonly Sample[] = [
  {
    changes: { day: 0.034, month: 0.114, week: -0.021 },
    name: "NVIDIA",
    price: 148.2,
    symbol: "NVDA",
  },
  {
    changes: { day: 0.016, month: 0.032, week: 0.009 },
    name: "Microsoft",
    price: 415.6,
    symbol: "MSFT",
  },
  {
    changes: { day: 0.008, month: -0.046, week: 0.028 },
    name: "Apple",
    price: 228.4,
    symbol: "AAPL",
  },
  {
    changes: { day: 0.002, month: 0.019, week: -0.007 },
    name: "Coca-Cola",
    price: 64.8,
    symbol: "KO",
  },
  {
    changes: { day: -0.006, month: 0.068, week: 0.042 },
    name: "Amazon",
    price: 201.3,
    symbol: "AMZN",
  },
  {
    changes: { day: -0.029, month: -0.083, week: 0.065 },
    name: "Tesla",
    price: 262.5,
    symbol: "TSLA",
  },
];

const sample = (
  symbol: string,
  name: string,
  price: number,
  day: number,
  week: number,
  month: number
): Sample => ({ changes: { day, month, week }, name, price, symbol });

const OTHERS: readonly Sample[] = [
  sample("GOOGL", "Alphabet", 182.1, 0.011, 0.024, 0.051),
  sample("META", "Meta", 588.4, 0.019, -0.012, 0.073),
  sample("NFLX", "Netflix", 891.3, -0.008, 0.031, 0.094),
  sample("AMD", "AMD", 139.6, 0.027, 0.048, -0.036),
  sample("PLTR", "Palantir", 71.9, 0.046, 0.088, 0.21),
  sample("COST", "Costco", 942.7, 0.004, 0.013, 0.027),
  sample("PEP", "PepsiCo", 158.2, -0.003, -0.011, -0.024),
  sample("JPM", "JPMorgan Chase", 241.5, 0.007, 0.016, 0.038),
  sample("V", "Visa", 309.8, 0.005, 0.009, 0.042),
  sample("RBLX", "Roblox", 57.4, -0.021, 0.036, 0.118),
  sample("VOO", "Vanguard S&P 500 ETF", 548.9, 0.006, 0.014, 0.031),
];

/** Found by these words alone. Nothing on the page tells of them. */
const SECRETS: readonly { sample: Sample; words: readonly string[] }[] = [
  {
    sample: {
      ...sample("SLOP", "StockSlop, Inc.", 4.2, 0.69, 0.42, 4.2),
      joke: "Our only product is this page. Analysts are speechless.",
    },
    words: ["slop", "stockslop", "ai"],
  },
  {
    sample: {
      ...sample("MOON", "The Moon", 384_400, 0.001, 0.002, 0.003),
      joke: "The price is the distance in kilometres. We are still early.",
    },
    words: ["moon", "rocket", "lambo"],
  },
  {
    sample: {
      ...sample("HODL", "Diamond Hands", 1, -0.38, -0.52, -0.81),
      joke: "It is not a loss until you look at it.",
    },
    words: ["hodl", "diamond", "hold"],
  },
  {
    sample: {
      ...sample("YOLO", "Rent Money", 1850, -0.97, 0.12, -0.99),
      joke: "Due on the first. The landlord does not take options.",
    },
    words: ["yolo", "rent", "wsb"],
  },
  {
    sample: {
      ...sample("DIP", "The Dip", 9.99, -0.05, -0.12, -0.31),
      joke: "You bought it. It dipped again.",
    },
    words: ["dip", "buy", "crash"],
  },
  {
    sample: {
      ...sample("GRASS", "Outside", 0, 0.1, 0.2, 0.3),
      joke: "Free, open on weekends, and nobody is touching it.",
    },
    words: ["grass", "outside", "sleep"],
  },
];

const ALL = [...SAMPLES, ...OTHERS];

/** Enough for a list that scrolls, by symbol as in the app. */
export const LISTED: readonly Sample[] = [
  ...SAMPLES,
  ...OTHERS.slice(0, 5),
].toSorted((a, b) => a.symbol.localeCompare(b.symbol));
/** The ones that only a search finds, too. */
export const EVERY: readonly Sample[] = [
  ...ALL,
  ...SECRETS.map((secret) => secret.sample),
];

export const sampleOf = (symbol: string | undefined) =>
  EVERY.find((other) => other.symbol === symbol);

/** All of the stocks for no query. The ones whose symbol begins with it come first. */
export const findSamples = (query: string): readonly Sample[] => {
  const asked = query.trim().toLowerCase();
  if (asked === "") {
    return ALL;
  }
  const bySymbol = ALL.filter(({ symbol }) =>
    symbol.toLowerCase().startsWith(asked)
  );
  const byName = ALL.filter(
    (other) =>
      !bySymbol.includes(other) && other.name.toLowerCase().includes(asked)
  );
  const secrets = SECRETS.filter(({ words }) => words.includes(asked));
  return [...secrets.map((secret) => secret.sample), ...bySymbol, ...byName];
};

/**
 * How a stock got to its change, as fractions of the price that it began at: from 0 to `change`,
 * with a wobble of its own.
 */
export const pathOf = (symbol: string, change: number, points: number) => {
  const index = EVERY.findIndex((other) => other.symbol === symbol);
  const size = Math.max(Math.abs(change), 0.004);
  return Array.from({ length: points }, (_, at) => {
    const share = at / (points - 1);
    const wobble =
      Math.sin(share * 9 + index * 1.9) + Math.sin(share * 23 + index) * 0.5;
    // None at either end.
    return change * share + wobble * size * 0.32 * Math.sin(share * Math.PI);
  });
};

const POINTS = 28;
const LINE = { height: 72, inset: 6, width: 240 };

/** The same as the outline of a chart. */
export const lineOf = (symbol: string, change: number) => {
  const values = pathOf(symbol, change, POINTS);
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  return values
    .map((value, at) => {
      const x = (at / (POINTS - 1)) * LINE.width;
      const y =
        LINE.height -
        LINE.inset -
        ((value - low) / span) * (LINE.height - LINE.inset * 2);
      return `${at === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
};
export const LINE_BOX = `0 0 ${LINE.width} ${LINE.height}`;
