"use client";

import { useContext, useMemo, useSyncExternalStore } from "react";
import { CatalogContext } from "./catalog-context";
import { seed } from "./seed";
import type { AdminState } from "./types";

// Products, collections, orders, customers and delivery zones come from the
// database (see catalog.ts and sales.ts) and are saved with server actions.
// Everything else is still PREVIEW data kept in this browser (localStorage)
// until its own tables are connected. Every screen reads through `useAdmin`.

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

/** Photos picked in this session are blob: links that die on reload, so they aren't saved. */
const withoutBlobs = (s: AdminState): AdminState => ({
  ...s,
  products: s.products.map((p) => ({ ...p, photos: p.photos.filter((ph) => !ph.src.startsWith("blob:")) })),
  home: { ...s.home, heroImage: s.home.heroImage.startsWith("blob:") ? SERVER.home.heroImage : s.home.heroImage },
});

function emit() {
  const raw = JSON.stringify(withoutBlobs(state));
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
            settings: { ...local.settings, zones: catalog.zones },
          }
        : local,
    [local, catalog],
  );
}

export const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 9)}`;
