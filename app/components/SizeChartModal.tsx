"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ChartId } from "../lib/content-types";
import { useSizeChart } from "./ShopContent";
import { CloseIcon } from "./icons";
import { useFocusTrap } from "../lib/useFocusTrap";

type Unit = "in" | "cm";

export function SizeChartModal({
  open,
  onClose,
  chart = "women",
  sizes,
  selected,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  /** Which chart to show: the product's women's or men's sizes. */
  chart?: ChartId;
  /** Sizes this product comes in; others are shown greyed out. */
  sizes?: string[];
  /** The size currently chosen on the product page, highlighted in the chart. */
  selected?: string;
  /** Choosing a size in the chart picks it on the product page and closes. */
  onSelect?: (size: string) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState<Unit>("in");
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const { title, rows, tips, measures } = useSizeChart(chart);
  const pick = (i: 0 | 1) => (pair: [number, number]) => pair[i];
  const value = pick(unit === "in" ? 0 : 1);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="size-chart"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          {/* A sheet from the bottom on phones, a centred dialog from tablet up */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal
            aria-labelledby="size-chart-title"
            className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white md:max-h-[calc(100dvh-48px)] md:max-w-[680px] md:rounded-[2px]"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-black/15 md:hidden" />

            <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-4 md:px-8 md:pt-7">
              <div className="flex flex-col gap-1">
                <h2 id="size-chart-title" className="text-2xl leading-[1.2] font-semibold md:text-[28px]">
                  Find your size
                </h2>
                <p className="text-sm text-muted">Body measurements, not garment measurements.</p>
              </div>
              <button
                type="button"
                data-autofocus
                aria-label="Close size chart"
                onClick={onClose}
                className="-mr-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-surface"
              >
                <CloseIcon className="size-4" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 md:px-8 md:pb-8">
              <div className="flex items-center justify-between gap-4 pb-3">
                <p className="text-sm leading-[1.4] uppercase">{title}</p>
                <div role="radiogroup" aria-label="Units" className="flex rounded-full bg-surface p-1 text-sm">
                  {(["in", "cm"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      role="radio"
                      aria-checked={unit === u}
                      onClick={() => setUnit(u)}
                      className={`h-8 cursor-pointer rounded-full px-3.5 transition-colors ${
                        unit === u ? "bg-white font-medium text-black shadow-sm" : "text-muted hover:text-black"
                      }`}
                    >
                      {u === "in" ? "Inches" : "cm"}
                    </button>
                  ))}
                </div>
              </div>

              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">{title}&apos;s sizes and body measurements in {unit === "in" ? "inches" : "centimetres"}</caption>
                <thead>
                  <tr className="border-b border-black text-xs tracking-[0.04em] text-muted uppercase">
                    <th scope="col" className="py-2.5 pr-2 font-normal">Size</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-normal">{measures[0]}</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-normal">Waist</th>
                    <th scope="col" className="py-2.5 pl-2 text-right font-normal">Hips</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => {
                    const offered = !sizes || sizes.includes(row.uk);
                    const isSelected = row.uk === selected;
                    return (
                      <tr
                        key={i}
                        className={`border-b border-black/10 ${isSelected ? "bg-surface" : ""} ${offered ? "" : "text-black/35"}`}
                      >
                        <th scope="row" className="relative py-0 pr-2 font-normal">
                          {isSelected && <span aria-hidden className="absolute inset-y-0 -left-5 w-[3px] bg-black md:-left-8" />}
                          {offered && onSelect ? (
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              aria-label={`Choose ${row.uk}`}
                              onClick={() => {
                                onSelect(row.uk);
                                onClose();
                              }}
                              className="group flex min-h-12 w-full cursor-pointer flex-col justify-center py-2 text-left"
                            >
                              <SizeName uk={row.uk} us={row.us} label={row.label} hover />
                            </button>
                          ) : (
                            <div className="flex min-h-12 flex-col justify-center py-2">
                              <SizeName uk={row.uk} us={row.us} label={row.label} />
                              {!offered && <span className="sr-only">Not available in this style</span>}
                            </div>
                          )}
                        </th>
                        {[row.bust, row.waist, row.hips].map((m, i) => (
                          <td key={i} className={`py-2 text-right tabular-nums ${i === 2 ? "pl-2" : "px-2"}`}>
                            {value(m)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {sizes && (
                <p className="pt-3 text-xs text-muted">Greyed-out sizes aren&apos;t made in this style. Tap a size to choose it.</p>
              )}

              <section aria-labelledby="how-to-measure" className="mt-7 flex flex-col gap-3">
                <h3 id="how-to-measure" className="text-sm leading-[1.4] uppercase">
                  How to measure
                </h3>
                <ul className="grid gap-3 sm:grid-cols-3">
                  {tips.map((t, i) => (
                    <li key={i} className="flex flex-col gap-1 rounded-[2px] bg-surface p-3.5">
                      <span className="text-sm font-medium">{t.name}</span>
                      <span className="text-[13px] leading-[1.5] text-black/70">{t.how}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-1 text-sm text-muted">
                  Between sizes? Choose the larger one for a relaxed fit, or{" "}
                  <Link href="/size-chart" className="text-black underline underline-offset-4 hover:text-sale">
                    ask about made to measure
                  </Link>
                  .
                </p>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SizeName({ uk, us, label, hover }: { uk: string; us: string; label: string; hover?: boolean }) {
  return (
    <>
      <span className={`text-[15px] font-medium ${hover ? "underline-offset-4 group-hover:underline" : ""}`}>{uk}</span>
      <span className="text-xs text-muted">
        {us} · {label}
      </span>
    </>
  );
}
