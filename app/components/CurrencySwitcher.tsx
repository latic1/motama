"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { currencies, setCurrency, useCurrency } from "../lib/currency";

/** A small "GH₵ ▾" button in the header that opens a list of currencies. */
export function CurrencySwitcher() {
  const code = useCurrency();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = currencies.find((c) => c.code === code)!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    // Focus the chosen currency so arrow keys / Tab start from it.
    ref.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    // Phones get the choice in the menu instead: the header has no room for it.
    <div ref={ref} className="relative hidden md:block">
      <button
        ref={button}
        type="button"
        aria-label={`Currency: ${current.name}. Change currency`}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 cursor-pointer items-center gap-1 rounded-full px-2.5 text-sm font-medium transition-colors hover:bg-surface"
      >
        {current.symbol}
        <svg viewBox="0 0 12 12" aria-hidden className={`size-2.5 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.fieldset
            id={listId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full right-0 z-10 mt-2 w-[240px] rounded-[2px] bg-white p-2 shadow-[0_12px_40px_rgba(0,0,0,0.12)] ring-1 ring-black/10"
          >
            <legend className="sr-only">Show prices in</legend>
            <p aria-hidden className="px-3 pt-2 pb-1.5 text-xs tracking-[0.04em] text-muted uppercase">
              Show prices in
            </p>
            {currencies.map((c) => (
              <label
                key={c.code}
                className="flex cursor-pointer items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm hover:bg-surface has-[:focus-visible]:bg-surface"
              >
                <input
                  type="radio"
                  name="currency"
                  value={c.code}
                  checked={c.code === code}
                  onChange={() => setCurrency(c.code)}
                  onClick={() => {
                    setOpen(false);
                    button.current?.focus();
                  }}
                  className="sr-only"
                />
                <span className="w-9 font-medium">{c.symbol}</span>
                <span className="flex-1">{c.name}</span>
                {c.code === code && (
                  <svg viewBox="0 0 16 16" aria-hidden className="size-4">
                    <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </label>
            ))}
            {code !== "GHS" && (
              <p className="border-t border-black/10 px-3 pt-2.5 pb-1.5 text-xs leading-[1.5] text-muted">
                Our prices are set in Ghana cedis. These are converted at sample exchange rates (plus 3%), not live ones yet.
              </p>
            )}
          </motion.fieldset>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The same choice as a row of buttons, for the phone menu (no room in the header). */
export function CurrencyChips() {
  const code = useCurrency();
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="pb-2.5 text-xl leading-[1.4]">Currency</legend>
      <div className="flex flex-wrap gap-2">
        {currencies.map((c) => (
          <label
            key={c.code}
            className="cursor-pointer rounded-full px-4 py-2 text-sm ring-1 ring-black/15 ring-inset has-[:checked]:bg-black has-[:checked]:text-white has-[:checked]:ring-black has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-black"
          >
            <input
              type="radio"
              name="currency-menu"
              value={c.code}
              checked={c.code === code}
              onChange={() => setCurrency(c.code)}
              className="sr-only"
            />
            <span aria-hidden>{c.symbol}</span>
            <span className="sr-only">{c.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
