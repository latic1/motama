import type { Currency } from "./currency";

/**
 * Cedis for one unit of each currency. SAMPLE figures: once the backend is
 * built these come from a daily exchange-rate feed (and the admin's overrides).
 * Kept apart from currency.ts so the server can record the rate on orders.
 */
export const CEDIS_PER: Record<Currency, number> = { GHS: 1, USD: 15.4, GBP: 19.6, EUR: 16.7 };
