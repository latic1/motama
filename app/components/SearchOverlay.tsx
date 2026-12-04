"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { allProducts, getDetails } from "../data/products";
import { shop, useShop } from "./shop-store";
import { formatPrice } from "../lib/format";
import { useFocusTrap } from "../lib/useFocusTrap";

export function SearchOverlay() {
  const { panel } = useShop();
  return (
    <AnimatePresence>
      {panel === "search" && <SearchDialog key="search" />}
    </AnimatePresence>
  );
}

function SearchDialog() {
  const [query, setQuery] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true, shop.panelOpener);
  const q = query.trim().toLowerCase();
  const results = q
    ? allProducts.filter((p) => {
        const category = getDetails(p.slug)?.category ?? "";
        return `${p.name} ${category}`.toLowerCase().includes(q);
      })
    : [];

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal
      aria-label="Search products"
      className="fixed inset-0 z-[60] bg-black/80 px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={shop.closePanel}
      onKeyDown={(e) => e.key === "Escape" && shop.closePanel()}
    >
      <div
        className="mx-auto mt-16 flex max-h-[min(496px,calc(100dvh-104px))] md:mt-[195px] md:max-h-[min(496px,calc(100dvh-235px))] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl bg-white text-[#333] shadow-[0_20px_40px_rgba(0,0,0,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <label className="flex h-14 shrink-0 items-center gap-3 px-5">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <circle cx="7.5" cy="7.5" r="6" stroke="rgba(0,0,0,0.45)" strokeWidth="2" />
            <path d="m12 12 4.5 4.5" stroke="rgba(0,0,0,0.45)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            data-autofocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            aria-label="Search products"
            className="h-8 flex-1 bg-transparent text-base outline-none placeholder:text-black/60 [&::-webkit-search-cancel-button]:hidden"
          />
        </label>

        {q && (
          <ul className="overflow-y-auto border-t border-black/5">
            {results.length === 0 && (
              <li className="px-5 py-4 text-sm text-black/60">
                No results for “{query.trim()}”
              </li>
            )}
            {results.map((p) => (
              <li key={p.slug} className="border-b border-black/5 last:border-0">
                <Link
                  href={`/products/${p.slug}`}
                  onClick={shop.closePanel}
                  className="flex flex-col gap-1 px-5 py-4 hover:bg-black/[0.03]"
                >
                  <span className="text-sm leading-[1.4] font-medium">{p.name}</span>
                  <span className="text-xs leading-[1.4] font-medium text-black/60">
                    {formatPrice(p.price)}
                    {p.compareAt && (
                      <s className="ml-1.5 font-normal">{formatPrice(p.compareAt)}</s>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
