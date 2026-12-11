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

// The brand is now spelled "Mottama", but this key and "motama-currency" keep
// the old spelling on purpose. Keep them fixed: renaming them would empty
// everyone's cart, favourites and currency.
const KEY = "motama-shop";
/** An earlier key: read once and moved to KEY. */
const LEGACY_KEY = "mottama-shop";
const EMPTY: State = { cart: [], favourites: [], recentlyViewed: [], panel: null };
const RECENT_LIMIT = 8;
/** Most of one item a shopper can order in one go: pieces are handwoven in small batches. */
export const MAX_QTY = 10;
const clampQty = (qty: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(qty) || 1));

let state: State = EMPTY;
let loaded = false;
/** The control that opened the current panel, so focus can return to it. */
let panelOpener: HTMLElement | null = null;
const listeners = new Set<() => void>();

/** Restores saved data, keeping each cart line's quantity within 1..MAX_QTY. */
function restore(saved: Partial<Saved>): Saved {
  const merged = { ...EMPTY, ...saved };
  return {
    cart: (merged.cart ?? []).map((line) => ({ ...line, qty: clampQty(line.qty) })),
    favourites: merged.favourites ?? [],
    recentlyViewed: merged.recentlyViewed ?? [],
  };
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  let raw: string | null = null;
  let legacy: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    legacy = localStorage.getItem(LEGACY_KEY);
    // Accounts used to be a demo kept in the browser, with names and
    // addresses. They're in the database now, so remove the old copies.
    localStorage.removeItem("motama-account");
    sessionStorage.removeItem("motama-last-order-v2");
  } catch {
    // Blocked storage: start empty.
  }
  // Use the current key when it exists, otherwise the old misspelt one.
  const selected = raw ?? legacy;
  if (selected) {
    try {
      state = { ...state, ...restore(JSON.parse(selected) as Partial<Saved>) };
    } catch {
      // Unreadable data: start empty.
    }
  }
  // Move the old key across. Remove it only once its data is safely copied,
  // or when the current key already holds the data.
  if (legacy !== null) {
    try {
      if (raw === null) localStorage.setItem(KEY, legacy);
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Copy failed: keep the old key so nothing is lost.
    }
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
      const saved = e.newValue ? (JSON.parse(e.newValue) as Partial<Saved>) : EMPTY;
      state = { ...state, ...restore(saved), panel: state.panel };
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
  /** `opener` is the button that opened the panel; focus returns to it on close. */
  openPanel(panel: Panel, opener?: HTMLElement | null) {
    panelOpener = opener ?? null;
    set({ panel });
  },
  /** For the search and cart pop-ups' focus handling. */
  panelOpener: () => panelOpener,
  closePanel: () => set({ panel: null }),

  /** Returns how many were actually added: fewer than asked when a line hits MAX_QTY. */
  addToCart(item: CartItem, opener?: HTMLElement | null): number {
    panelOpener = opener ?? null;
    const existing = state.cart.find((c) => sameLine(c, item));
    const before = existing?.qty ?? 0;
    const after = existing ? clampQty(before + item.qty) : clampQty(item.qty);
    set({
      cart: existing
        ? state.cart.map((c) => (c === existing ? { ...c, qty: after } : c))
        : [...state.cart, { ...item, qty: after }],
      panel: "cart",
    });
    return after - before;
  },

  setQty(item: CartItem, qty: number) {
    set({
      cart:
        qty < 1
          ? state.cart.filter((c) => c !== item)
          : state.cart.map((c) => (c === item ? { ...c, qty: clampQty(qty) } : c)),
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
