"use client";

import { convert, formatMoney, useCurrency } from "../lib/currency";

type Props =
  /** One cedi amount, optionally times a quantity. */
  | { amount: number; qty?: number; items?: never }
  /**
   * A total of [cedis, qty] pairs. Each unit price is converted (and rounded)
   * first, so a total always equals the sum of the lines shown above it.
   */
  | { items: [number, number][]; amount?: never; qty?: never };

/** A price in the shopper's chosen currency. Amounts passed in are cedis. */
export function Price(props: Props) {
  const code = useCurrency();
  const lines = props.items ?? [[props.amount, props.qty ?? 1]];
  const total = lines.reduce((n, [cedis, qty]) => n + convert(cedis, code) * qty, 0);
  return <>{formatMoney(total, code)}</>;
}
