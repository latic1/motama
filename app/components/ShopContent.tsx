"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_RATES } from "../lib/rates";
import type { ChartId, ChartView, Policy, ShopRates, SiteInfo } from "../lib/content-types";

/** The parts of the owner's content that the shop's interactive pieces need. */
export type ShopContentValue = {
  rates: ShopRates;
  site: SiteInfo;
  sizeCharts: Record<ChartId, ChartView>;
  /** Shipping and returns, summarised on product pages. */
  policies: Policy[];
};

const Context = createContext<ShopContentValue | null>(null);

export function ShopContentProvider({ value, children }: { value: ShopContentValue; children: ReactNode }) {
  return <Context value={value}>{children}</Context>;
}

function useShopContent() {
  const value = useContext(Context);
  if (!value) throw new Error("Shop content is only available inside SiteShell.");
  return value;
}

/** Exchange rates. Outside the shop (there's no provider) the built-in samples are used. */
export function useShopRates(): ShopRates {
  return useContext(Context)?.rates ?? DEFAULT_RATES;
}

export const useSiteInfo = () => useShopContent().site;
export const useSizeChart = (id: ChartId) => useShopContent().sizeCharts[id];
export const usePolicy = (slug: string) => useShopContent().policies.find((p) => p.slug === slug);
