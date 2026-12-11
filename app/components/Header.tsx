"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { authClient } from "../lib/auth-client";
import { CurrencyChips, CurrencySwitcher } from "./CurrencySwitcher";
import { CartIcon, HeartIcon, SearchIcon, UserIcon } from "./icons";
import { Logo } from "./Logo";
import { shop, useShop } from "./shop-store";

// Search and cart are only downloaded when first opened (or hovered/focused),
// so their code and the product list stay out of every page's first load.
const loadSearch = () => import("./SearchOverlay");
const loadCart = () => import("./CartDrawer");
const SearchOverlay = dynamic(() => loadSearch().then((m) => m.SearchOverlay), {
  loading: () => <PanelLoading panel="search" />,
});
const CartDrawer = dynamic(() => loadCart().then((m) => m.CartDrawer), {
  loading: () => <PanelLoading panel="cart" />,
});

/** Stands in for the search or cart pop-up while its code downloads. */
function PanelLoading({ panel }: { panel: "search" | "cart" }) {
  const { panel: open } = useShop();
  if (open !== panel) return null;
  return panel === "cart" ? (
    <div className="fixed inset-0 z-[60]" onClick={shop.closePanel}>
      <div
        role="status"
        className="absolute inset-y-0 right-0 flex w-full max-w-[500px] items-center justify-center bg-white text-sm text-muted shadow-[-20px_0_40px_rgba(0,0,0,0.08)]"
      >
        Loading your cart…
      </div>
    </div>
  ) : (
    <div className="fixed inset-0 z-[60] bg-black/80 px-4" onClick={shop.closePanel}>
      <div
        role="status"
        className="mx-auto mt-16 flex h-14 w-full max-w-[500px] items-center rounded-2xl bg-white px-5 text-sm text-muted md:mt-[195px]"
      >
        Loading search…
      </div>
    </div>
  );
}

// Framer's default component transition for this template.
const spring: Transition = { type: "spring", bounce: 0.2, duration: 0.4 };

const infoLinks = [
  { label: "Our story", href: "/about" },
  { label: "The cloth", href: "/the-cloth" },
  { label: "Meet the weavers", href: "/the-weavers" },
  { label: "Returns", href: "/returns" },
  { label: "Shipping", href: "/shipping" },
  { label: "Order cancellation", href: "/order-cancellation" },
  { label: "Payment options", href: "/payment-options" },
  { label: "Contact", href: "/contact" },
];

// Shared hover for the round icon buttons on the right of the header.
const iconButton =
  "size-10 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-surface";

export function Header() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  // Panels stay mounted once opened, so their closing animation can play.
  const [used, setUsed] = useState<{ search?: boolean; cart?: boolean }>({});
  const { panel, cart, favourites } = useShop();
  const { data: session } = authClient.useSession();
  const signedInAs = session?.user.name.split(" ")[0];
  if (panel && !used[panel]) setUsed({ ...used, [panel]: true });
  const cartCount = cart.reduce((n, item) => n + item.qty, 0);

  // Esc closes search/cart; the page behind them doesn't scroll.
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && shop.closePanel();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [panel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <header ref={ref} className="sticky top-0 z-50 w-full bg-white">
      <nav className="gutter page-x relative flex h-[88px] items-center justify-between py-6">
        <div className="flex items-center gap-5">
          <button
            ref={menuButton}
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls={open ? "site-menu" : undefined}
            onClick={() => setOpen((o) => !o)}
            className="group relative h-5 w-6 cursor-pointer"
          >
            <motion.span
              className="absolute top-1.5 left-0 h-px w-6 bg-black transition-colors duration-200 group-hover:bg-sale"
              initial={false}
              animate={open ? { y: 3.5, rotate: 45 } : { y: 0, rotate: 0 }}
              transition={spring}
            />
            <motion.span
              className={`absolute top-[13px] left-0 h-px bg-black transition-[width,background-color] duration-300 group-hover:bg-sale ${
                open ? "w-6" : "w-6 group-hover:w-3.5"
              }`}
              initial={false}
              animate={open ? { y: -3.5, rotate: -45 } : { y: 0, rotate: 0 }}
              transition={spring}
            />
          </button>
          <Link href="/women" className="hidden text-sm leading-[1.6] underline-offset-4 transition-colors hover:text-sale hover:underline md:block">
            Women
          </Link>
          <Link href="/men" className="hidden text-sm leading-[1.6] underline-offset-4 transition-colors hover:text-sale hover:underline md:block">
            Men
          </Link>
        </div>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <Logo />
        </div>

        <div className="flex items-center md:gap-2.5">
          <CurrencySwitcher />
          <button
            type="button"
            aria-label="Search"
            onClick={(e) => shop.openPanel("search", e.currentTarget)}
            onPointerEnter={loadSearch}
            onFocus={loadSearch}
            className={`flex ${iconButton}`}
          >
            <SearchIcon className="size-5" />
          </button>
          <Link
            href="/favourites"
            aria-label={`Favourites (${favourites.length})`}
            className={`relative hidden md:flex ${iconButton}`}
          >
            <HeartIcon className="size-5" />
            <CountBadge count={favourites.length} />
          </Link>
          <Link
            href="/account"
            aria-label={signedInAs ? `Your account (${signedInAs})` : "Sign in"}
            className={`relative hidden md:flex ${iconButton}`}
          >
            <UserIcon className="size-5" />
            {session && (
              <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-stock ring-2 ring-white" />
            )}
          </Link>
          <button
            type="button"
            aria-label={`Cart (${cartCount})`}
            onClick={(e) => shop.openPanel("cart", e.currentTarget)}
            onPointerEnter={loadCart}
            onFocus={loadCart}
            className={`relative flex ${iconButton}`}
          >
            <CartIcon className="size-[18px]" />
            <CountBadge count={cartCount} />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className="gutter page-x absolute inset-x-0 top-full"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={spring}
          >
            <MenuPanel onNavigate={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {used.search && <SearchOverlay />}
      {used.cart && <CartDrawer />}
    </header>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] leading-none font-semibold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function MenuPanel({ onNavigate }: { onNavigate: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Move focus to the first visible link when the menu opens.
  useEffect(() => {
    const first = [...(panelRef.current?.querySelectorAll("a") ?? [])].find(
      (a) => a.offsetParent !== null,
    );
    first?.focus();
  }, []);

  const links = [
    { label: "Women", href: "/women", mobileOnly: true },
    { label: "Men", href: "/men", mobileOnly: true },
    { label: "Favourites", href: "/favourites", mobileOnly: true },
    { label: "Account", href: "/account", mobileOnly: true },
    ...infoLinks.map((l) => ({ ...l, mobileOnly: false })),
  ];

  return (
    <div
      ref={panelRef}
      id="site-menu"
      className="flex flex-col gap-10 bg-white p-8 md:flex-row md:justify-between md:gap-2.5"
    >
      <div className="flex flex-col gap-2.5 md:w-[186px]">
        <p className="text-xl leading-[1.4]">Info</p>
        <ul className="flex flex-col gap-2.5">
          {links.map((l) => (
            <li key={l.label} className={l.mobileOnly ? "md:hidden" : undefined}>
              <Link
                href={l.href}
                onClick={onNavigate}
                className="inline-block text-sm leading-[1.6] transition-[color,translate] duration-200 hover:translate-x-1 hover:text-sale"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="md:hidden">
        <CurrencyChips />
      </div>

      <div className="flex flex-col gap-2.5 md:w-[440px]">
        <p className="text-xl leading-[1.4]">Mottama&apos;s store</p>
        <div className="relative h-[178px] w-full overflow-hidden md:h-[190px]">
          <Image
            src="/images/store.jpg"
            alt="Two models in colourful jackets and sunglasses"
            fill
            sizes="(min-width: 810px) 440px, 100vw"
            className="object-cover"
          />
        </div>
        <Link
          href="/all-products"
          onClick={onNavigate}
          className="mt-0.5 self-start text-sm leading-[1.2] font-medium underline-offset-4 hover:underline"
        >
          Discover all
        </Link>
      </div>
    </div>
  );
}
