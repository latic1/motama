"use client";

import { useContext, useMemo, useSyncExternalStore } from "react";
import { FOREIGN } from "../../lib/content-types";
import { CatalogContext } from "./catalog-context";
import { seed } from "./seed";
import type { AdminState } from "./types";

// Products, collections, orders, customers, delivery zones, content (policies,
// size charts, home page, story, contact) and exchange rates come from the
// database (catalog.ts, sales.ts, lib/content.ts) and are saved with server
// actions. Payments and the owner's details are still PREVIEW
// data kept in this browser (localStorage). Every screen reads through `useAdmin`.

// Old spelling kept on purpose: renaming it would clear saved preview edits.
const KEY = "motama-admin-preview";
const SERVER = seed();

let state: AdminState = SERVER;
let loaded = false;
/** What this tab last read or wrote, to notice when another tab has saved since. */
let lastRaw: string | null = null;
const listeners = new Set<() => void>();

const readRaw = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Takes on what's saved, if it differs from what this tab last saw. */
function sync(raw: string | null) {
  if (raw === lastRaw) return false;
  lastRaw = raw;
  let next = seed();
  try {
    const saved = raw ? (JSON.parse(raw) as AdminState) : null;
    if (saved?.version === SERVER.version) next = saved;
  } catch {
    // Unreadable or old data: start again from the sample data.
  }
  state = next;
  return true;
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  // Nothing saved yet: keep the sample data already in memory.
  const raw = readRaw();
  if (raw) sync(raw);
  else lastRaw = null;
}

// Another tab saved: show its changes here too.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== null) return;
    loaded = true;
    if (sync(readRaw())) listeners.forEach((l) => l());
  });
}

function emit() {
  const raw = JSON.stringify(state);
  try {
    localStorage.setItem(KEY, raw);
    lastRaw = raw;
  } catch {
    // Storage full or blocked: the change still shows until reload.
  }
  listeners.forEach((l) => l());
}

export const admin = {
  update(change: (draft: AdminState) => AdminState) {
    load();
    // Apply the change on top of the latest saved copy, in case another tab
    // saved since (this tab's own unsaved photo links survive when none did).
    if (typeof window !== "undefined") sync(readRaw());
    state = change(state);
    emit();
  },
  reset() {
    state = seed();
    emit();
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const getSnapshot = () => {
  load();
  return state;
};

export function useAdmin(): AdminState {
  const local = useSyncExternalStore(subscribe, getSnapshot, () => SERVER);
  const catalog = useContext(CatalogContext);
  // The database's records replace the preview ones.
  return useMemo(
    () =>
      catalog
        ? {
            ...local,
            products: catalog.products,
            collections: catalog.collections,
            orders: catalog.orders,
            customers: catalog.customers,
            ...catalog.content,
            settings: {
              ...local.settings,
              zones: catalog.zones,
              currencies: FOREIGN.map((code) => ({
                code,
                rate: catalog.rates.cedisPer[code],
                override: null,
                roundTo: catalog.rates.roundTo[code],
              })),
              bufferPercent: catalog.rates.bufferPercent,
              ratesUpdatedAt: catalog.rates.updatedAt,
              messages: catalog.messages,
            },
          }
        : local,
    [local, catalog],
  );
}

export const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 9)}`;
