import { alpaca } from "./alpaca";
import type { CategoryPlugin, MarketDataPlugin } from "./contract";
import { tickerinside } from "./tickerinside";

/*
 * The provider plugins each setting can name. To add one, implement its plugin type in a
 * folder of its own and list it here.
 */
const marketDataPlugins = new Map<string, MarketDataPlugin>([
  ["alpaca", alpaca],
]);
const categoryPlugins = new Map<string, CategoryPlugin>([
  ["tickerinside", tickerinside],
]);

const create = <T>(
  plugins: ReadonlyMap<string, () => T>,
  setting: string,
  id: string
) => {
  const plugin = plugins.get(id);
  if (!plugin) {
    throw new Error(
      `Unknown ${setting} "${id}". Available: ${[...plugins.keys()].join(", ")}`
    );
  }
  return plugin();
};

export const createMarketDataProvider = (id: string) =>
  create(marketDataPlugins, "MARKET_DATA_PROVIDER", id);

export const createCategoryProvider = (id: string) =>
  create(categoryPlugins, "CATEGORY_PROVIDER", id);
