import { useSyncExternalStore } from "react";

// Cart and favourites live in localStorage, so they survive reloads on this
// browser. There is no server-side account behind them.

export type CartItem = {
  slug: string;
  /** Only on items added before colour choice was removed. */
  color?: string;
  size: string;
  qty: number;
  /** Optional note the shopper left with this item. */
  note?: string;
};

type Saved = { cart: CartItem[]; favourites: string[]; recentlyViewed: string[] };
export type Panel = "search" | "cart" | null;
type State = Saved & { panel: Panel };

const KEY = "mottama-shop";
const EMPTY: State = { cart: [], favourites: [], recentlyViewed: [], panel: null };
const RECENT_LIMIT = 8;

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as Saved) };
  } catch {
    // Unreadable or blocked storage: start empty.
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  if ("cart" in next || "favourites" in next || "recentlyViewed" in next) {
    try {
      const saved: Saved = {
        cart: state.cart,
        favourites: state.favourites,
        recentlyViewed: state.recentlyViewed,
      };
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Storage full or blocked: keep the in-memory state.
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  // Keep other tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    try {
      const saved = e.newValue ? (JSON.parse(e.newValue) as Saved) : EMPTY;
      state = { ...state, ...EMPTY, ...saved, panel: state.panel };
    } catch {
      return;
    }
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};

export function useShop() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

// Items with different notes stay on separate lines.
const sameLine = (a: CartItem, b: Omit<CartItem, "qty">) =>
  a.slug === b.slug &&
  (a.color ?? "") === (b.color ?? "") &&
  a.size === b.size &&
  (a.note ?? "") === (b.note ?? "");

export const shop = {
  openPanel: (panel: Panel) => set({ panel }),
  closePanel: () => set({ panel: null }),

  addToCart(item: CartItem) {
    const existing = state.cart.find((c) => sameLine(c, item));
    set({
      cart: existing
        ? state.cart.map((c) =>
            c === existing ? { ...c, qty: c.qty + item.qty } : c,
          )
        : [...state.cart, item],
      panel: "cart",
    });
  },

  setQty(item: CartItem, qty: number) {
    set({
      cart:
        qty < 1
          ? state.cart.filter((c) => c !== item)
          : state.cart.map((c) => (c === item ? { ...c, qty } : c)),
    });
  },

  clearCart() {
    set({ cart: [], panel: null });
  },

  remove(item: CartItem) {
    set({ cart: state.cart.filter((c) => c !== item) });
  },

  /** Moves a product to the front of the recently-viewed list. */
  viewed(slug: string) {
    if (state.recentlyViewed[0] === slug) return;
    set({
      recentlyViewed: [slug, ...state.recentlyViewed.filter((s) => s !== slug)].slice(
        0,
        RECENT_LIMIT,
      ),
    });
  },

  toggleFavourite(slug: string) {
    set({
      favourites: state.favourites.includes(slug)
        ? state.favourites.filter((s) => s !== slug)
        : [...state.favourites, slug],
    });
  },
};
