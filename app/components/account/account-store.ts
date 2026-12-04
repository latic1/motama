import { useSyncExternalStore } from "react";
import { allProducts } from "../../data/products";

// DEMO accounts: everything lives in this browser's localStorage. Passwords are
// never stored or checked. Replace with a real auth provider before launch.

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type Address = {
  id: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
  phone: string;
  isDefault: boolean;
};

export type OrderItem = {
  slug: string;
  size: string;
  qty: number;
  price: number;
  /** The note the shopper left with this item, if any. */
  note?: string;
};

export type OrderStatus = "Processing" | "Shipped" | "Delivered";

export type Order = {
  id: string;
  date: string; // ISO
  status: OrderStatus;
  items: OrderItem[];
  shipping: number;
  address: string;
  /** Sample orders are created with the account, until checkout exists. */
  sample: boolean;
};

export type Account = {
  profile: Profile;
  addresses: Address[];
  orders: Order[];
};

type Saved = {
  accounts: Record<string, Account>;
  current: string | null;
};

const KEY = "motama-account";
const EMPTY: Saved = { accounts: {}, current: null };

// The most recent checkout order, for the confirmation page. It holds a name,
// address and phone number, so it lives in sessionStorage (cleared when the tab
// closes) and is also cleared on sign-out, not kept for the next visitor.
const LAST_ORDER_KEY = "motama-last-order";
let lastOrder: Order | null = null;

let saved: Saved = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

export type AccountSnapshot = { ready: boolean; account: Account | null; lastOrder: Order | null };
const SERVER: AccountSnapshot = { ready: false, account: null, lastOrder: null };
let snapshot: AccountSnapshot = SERVER;

const keyFor = (email: string) => email.trim().toLowerCase();

function refreshSnapshot() {
  snapshot = {
    ready: true,
    account: saved.current ? (saved.accounts[saved.current] ?? null) : null,
    lastOrder,
  };
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Saved & { lastOrder?: unknown };
      saved = { accounts: parsed.accounts ?? {}, current: parsed.current ?? null };
      // Older versions kept the last order here permanently: remove it.
      if ("lastOrder" in parsed) localStorage.setItem(KEY, JSON.stringify(saved));
    }
  } catch {
    // Unreadable or blocked storage: start signed out.
  }
  try {
    const rawOrder = sessionStorage.getItem(LAST_ORDER_KEY);
    lastOrder = rawOrder ? (JSON.parse(rawOrder) as Order) : null;
  } catch {
    lastOrder = null;
  }
  refreshSnapshot();
}

function setLastOrder(order: Order | null) {
  lastOrder = order;
  try {
    if (order) sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
    else sessionStorage.removeItem(LAST_ORDER_KEY);
  } catch {
    // Blocked storage: keep it in memory for this page only.
  }
}

function commit(next: Saved) {
  saved = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage full or blocked: keep the in-memory state.
  }
  refreshSnapshot();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    try {
      const parsed = e.newValue ? (JSON.parse(e.newValue) as Saved) : EMPTY;
      const next = { accounts: parsed.accounts ?? {}, current: parsed.current ?? null };
      // Signed out or switched account in another tab: this tab's last order
      // belongs to the previous person, so drop it too.
      if (next.current !== saved.current) setLastOrder(null);
      saved = next;
    } catch {
      return;
    }
    refreshSnapshot();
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
  return snapshot;
};

/** `ready` is false until the browser's saved account has been read. */
export function useAccount() {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER);
}

const newId = () => Math.random().toString(36).slice(2, 10);

// Time-based, plus random letters so two orders in the same millisecond still differ.
// A server-side order system should hand out the real numbers.
export const newOrderId = () =>
  `MT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

function sampleOrders(): Order[] {
  const pick = (slug: string) => allProducts.find((p) => p.slug === slug)!;
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const line = (slug: string, size: string, qty = 1): OrderItem => ({
    slug,
    size,
    qty,
    price: pick(slug).price,
  });
  return [
    {
      id: newOrderId(),
      date: new Date(now - 3 * day).toISOString(),
      status: "Shipped",
      items: [line("woman-fashionable-attire", "UK 10"), line("stretch-tee-milk", "UK 10", 2)],
      shipping: 0,
      address: "",
      sample: true,
    },
    {
      id: newOrderId(),
      date: new Date(now - 34 * day).toISOString(),
      status: "Delivered",
      items: [line("smiling-woman-hoodie", "UK 12")],
      shipping: 5,
      address: "",
      sample: true,
    },
  ];
}

function update(fn: (account: Account) => Account) {
  const current = saved.current;
  if (!current || !saved.accounts[current]) return;
  commit({ ...saved, accounts: { ...saved.accounts, [current]: fn(saved.accounts[current]) } });
}

export const accounts = {
  /** Creates an account and signs in. Returns an error message if the email is taken. */
  register(profile: Omit<Profile, "phone">): string | null {
    const key = keyFor(profile.email);
    if (saved.accounts[key]) return "An account with this email already exists. Sign in instead.";
    const account: Account = {
      profile: { ...profile, email: profile.email.trim(), phone: "" },
      addresses: [],
      orders: sampleOrders(),
    };
    commit({ ...saved, accounts: { ...saved.accounts, [key]: account }, current: key });
    return null;
  },

  /** Demo sign-in: any password works; unknown emails get a new account. */
  signIn(email: string) {
    const key = keyFor(email);
    if (saved.accounts[key]) {
      commit({ ...saved, current: key });
      return;
    }
    const name = key.split("@")[0].split(/[._-]/)[0] || "there";
    accounts.register({
      firstName: name.charAt(0).toUpperCase() + name.slice(1),
      lastName: "",
      email,
    });
  },

  signOut() {
    setLastOrder(null);
    commit({ ...saved, current: null });
  },

  /** Returns an error message if the new email belongs to another account. */
  updateProfile(profile: Profile): string | null {
    const current = saved.current;
    if (!current) return null;
    const nextKey = keyFor(profile.email);
    if (nextKey !== current && saved.accounts[nextKey]) {
      return "Another account already uses this email.";
    }
    const account = { ...saved.accounts[current], profile: { ...profile, email: profile.email.trim() } };
    const rest = { ...saved.accounts };
    delete rest[current];
    commit({ ...saved, accounts: { ...rest, [nextKey]: account }, current: nextKey });
    return null;
  },

  /** Records a checkout order: on the signed-in account, and as the last order. */
  placeOrder(order: Order) {
    const current = saved.current;
    const withOrder =
      current && saved.accounts[current]
        ? {
            ...saved.accounts,
            [current]: { ...saved.accounts[current], orders: [order, ...saved.accounts[current].orders] },
          }
        : saved.accounts;
    setLastOrder(order);
    commit({ ...saved, accounts: withOrder });
  },

  saveAddress(address: Omit<Address, "id"> & { id?: string }) {
    update((a) => {
      const id = address.id ?? newId();
      const isDefault = address.isDefault || a.addresses.length === 0;
      const others = a.addresses
        .filter((x) => x.id !== id)
        .map((x) => (isDefault ? { ...x, isDefault: false } : x));
      const existing = a.addresses.findIndex((x) => x.id === id);
      const next = { ...address, id, isDefault };
      const list = [...others];
      list.splice(existing === -1 ? list.length : existing, 0, next);
      return { ...a, addresses: list };
    });
  },

  deleteAddress(id: string) {
    update((a) => {
      const list = a.addresses.filter((x) => x.id !== id);
      if (list.length && !list.some((x) => x.isDefault)) list[0] = { ...list[0], isDefault: true };
      return { ...a, addresses: list };
    });
  },

  setDefaultAddress(id: string) {
    update((a) => ({
      ...a,
      addresses: a.addresses.map((x) => ({ ...x, isDefault: x.id === id })),
    }));
  },
};

export const orderTotal = (o: Order) =>
  o.items.reduce((n, i) => n + i.price * i.qty, 0) + o.shipping;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const formatAddress = (a: Address) =>
  [a.line1, a.line2, a.city, a.region, a.country].filter(Boolean).join(", ");
