/**
 * Single registry of OpenAPI tags. Modules reference `tags.<key>.name` so every
 * operation's tag is declared (with a description) in the document.
 */
export const tags = {
  health: {
    name: "Health",
    description: "Service liveness and runtime status.",
  },
  market: {
    name: "Market",
    description:
      "Stocks, prices and news, passed on from the market data provider. The list of stocks is kept in memory, and so are the bars of charts, for minutes.",
  },
  categories: {
    name: "Categories",
    description:
      "Stocks grouped by theme, for someone who has not picked any yet. Not investment advice.",
  },
};
