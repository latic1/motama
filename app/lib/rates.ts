import type { ShopRates } from "./content-types";
import type { Currency } from "./currency";

/**
 * Built-in sample rates (cedis for one unit), used until the owner saves their
 * own in Admin → Settings → Currencies. The live rates come from the database:
 * see getShopContent() in content.ts.
 */
export const CEDIS_PER: Record<Currency, number> = { GHS: 1, USD: 15.4, GBP: 19.6, EUR: 16.7 };

export const DEFAULT_RATES: ShopRates = {
  cedisPer: { ...CEDIS_PER },
  roundTo: { GHS: 1, USD: 1, GBP: 1, EUR: 1 },
  bufferPercent: 3,
  updatedAt: null,
};
