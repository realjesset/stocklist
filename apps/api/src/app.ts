import { Elysia } from "elysia";

import { env } from "./config/env";
import { categories } from "./modules/categories";
import { health } from "./modules/health";
import { market } from "./modules/market";
import { createDirectory } from "./modules/market/directory";
import { openapiPlugin } from "./openapi";
import { createCategoryProvider, createMarketDataProvider } from "./providers";

const marketData = createMarketDataProvider(env.marketDataProvider);
const categoryProvider = createCategoryProvider(env.categoryProvider);
const listStocks = createDirectory(async () => await marketData.listStocks());

export const app = new Elysia({
  // A client that cannot keep up is dropped once this much is waiting for it here. What the
  // operating system had buffered by then still arrives first; `relayedAt` shows its age.
  websocket: { backpressureLimit: 1024 * 1024, closeOnBackpressureLimit: true },
})
  .use(openapiPlugin)
  .group("/api", (api) =>
    api
      .use(health)
      .use(market(marketData, listStocks))
      .use(categories(categoryProvider, listStocks))
  );
