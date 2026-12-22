import { alpaca } from "./alpaca";
import type { MarketDataProvider, ProviderPlugin } from "./contract";

/**
 * The providers MARKET_DATA_PROVIDER can name. To add one, implement `ProviderPlugin` in a
 * folder of its own and list it here.
 */
const plugins = new Map<string, ProviderPlugin>([["alpaca", alpaca]]);

export const createProvider = (id: string): MarketDataProvider => {
  const plugin = plugins.get(id);
  if (!plugin) {
    throw new Error(
      `Unknown MARKET_DATA_PROVIDER "${id}". Available: ${[...plugins.keys()].join(", ")}`
    );
  }
  return plugin();
};
