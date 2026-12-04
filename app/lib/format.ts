// One place for money formatting, so switching currency (e.g. to cedis) is a
// one-line change. Whole amounts show no decimals ("$1,085"); others show two.
const CURRENCY = "USD";
const LOCALE = "en-US";

const whole = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Shown instead of "$NaN" if a price is ever missing or broken. */
const NO_PRICE = "—";

export const formatPrice = (amount: number) =>
  Number.isFinite(amount) ? (Number.isInteger(amount) ? whole : exact).format(amount) : NO_PRICE;
