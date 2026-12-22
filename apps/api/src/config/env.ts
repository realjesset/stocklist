export const env = {
  port: Number(Bun.env.PORT ?? 3000),
  marketDataProvider: Bun.env.MARKET_DATA_PROVIDER ?? "alpaca",
  categoryProvider: Bun.env.CATEGORY_PROVIDER ?? "tickerinside",
};
