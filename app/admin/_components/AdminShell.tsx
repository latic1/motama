"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType, type ReactNode, type SVGProps } from "react";
import { useAdmin } from "../_lib/store";
import { SignOutButton } from "./SignOutButton";
import {
  ExternalIcon,
  GearIcon,
  HomeIcon,
  MenuIcon,
  OrdersIcon,
  StackIcon,
  TagIcon,
  TextIcon,
  UsersIcon,
} from "./icons";

type NavItem = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

export const NAV: NavItem[] = [
  { href: "/admin", label: "Home", icon: HomeIcon },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon },
  { href: "/admin/products", label: "Products", icon: TagIcon },
  { href: "/admin/collections", label: "Collections", icon: StackIcon },
  { href: "/admin/customers", label: "Customers", icon: UsersIcon },
  { href: "/admin/content", label: "Content", icon: TextIcon },
  { href: "/admin/settings", label: "Settings", icon: GearIcon },
];

// Phone tab bar: the four daily jobs, and everything else under More.
const TABS: NavItem[] = [NAV[0], NAV[1], NAV[2], NAV[4], { href: "/admin/more", label: "More", icon: MenuIcon }];
const UNDER_MORE = ["/admin/collections", "/admin/content", "/admin/settings", "/admin/more"];

const isActive = (path: string | null, href: string) =>
  !!path && (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

function useToConfirm() {
  const { orders } = useAdmin();
  return orders.filter((o) => !o.cancelled && (o.stage === "new" || o.payment.status === "awaiting")).length;
}

function SideNav({ path }: { path: string | null }) {
  const toConfirm = useToConfirm();
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const on = isActive(path, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-[2px] px-3 text-[15px] transition-colors ${
                on ? "bg-black font-medium text-white" : "hover:bg-black/5"
              }`}
            >
              <Icon className="size-5" />
              {label}
              {href === "/admin/orders" && toConfirm > 0 && (
                <span className={`ml-auto rounded-[2px] px-1.5 text-[12px] font-semibold tabular-nums ${on ? "bg-white text-black" : "bg-ribbon"}`}>
                  {toConfirm}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function TabBar({ path }: { path: string | null }) {
  const toConfirm = useToConfirm();
  return (
    <ul className="grid grid-cols-5">
      {TABS.map(({ href, label, icon: Icon }) => {
        const on = href === "/admin/more" ? UNDER_MORE.some((h) => isActive(path, h)) : isActive(path, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={on ? "page" : undefined}
              className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${
                on ? "font-semibold text-black" : "text-muted"
              }`}
            >
              {on && <span className="absolute top-0 h-[3px] w-8 bg-black" />}
              <Icon className="size-6" />
              {label}
              {href === "/admin/orders" && toConfirm > 0 && (
                <span className="absolute top-2 left-1/2 ml-2 min-w-5 rounded-full bg-ribbon px-1 text-center text-[11px] leading-5 font-semibold text-black tabular-nums">
                  {toConfirm}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// The current address is only known in the browser for pages like
// /admin/orders/[id], so the menus render once without a highlight first.
function WithPath({ children }: { children: (path: string | null) => ReactNode }) {
  return <>{children(usePathname())}</>;
}
function Nav({ children }: { children: (path: string | null) => ReactNode }) {
  return (
    <Suspense fallback={children(null)}>
      <WithPath>{children}</WithPath>
    </Suspense>
  );
}

function Wordmark() {
  return (
    <Link href="/admin" className="flex items-baseline gap-2" aria-label="Mottama admin home">
      <span className="font-logo text-[24px] leading-none font-medium tracking-[0.06em]">MOTTAMA</span>
      <span className="text-[12px] font-medium tracking-[0.08em] text-muted uppercase">Admin</span>
    </Link>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-surface lg:flex-row">
      {/* Desktop and tablet-landscape: menu on the left */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r border-black/10 bg-white px-3 py-6 lg:flex">
        <div className="px-3">
          <Wordmark />
        </div>
        <nav aria-label="Admin" className="flex-1">
          <Nav>{(path) => <SideNav path={path} />}</Nav>
        </nav>
        <Link href="/" className="flex h-11 items-center gap-3 px-3 text-[15px] text-muted hover:text-black">
          <ExternalIcon className="size-5" />
          View the shop
        </Link>
        <SignOutButton className="-mt-6 flex h-11 cursor-pointer items-center gap-3 px-3 text-left text-[15px] text-muted hover:text-black disabled:opacity-50">
          <span className="size-5" aria-hidden="true" />
          Sign out
        </SignOutButton>
      </aside>

      {/* Phone: slim top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/10 bg-white px-4 lg:hidden">
        <Wordmark />
        <Link href="/" className="flex h-11 items-center gap-1.5 text-sm text-muted">
          View shop
          <ExternalIcon className="size-4" />
        </Link>
      </header>

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="border-b border-black/10 bg-ribbon px-4 py-2 text-[13px] leading-snug md:px-8">
          <strong className="font-semibold">Partly connected.</strong> Products, collections, orders, customers and
          delivery zones are live. Content, currencies, payments and messages are still sample data kept in this
          browser, and no messages or payments are sent.
        </p>
        <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pt-5 pb-28 md:px-8 md:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Phone: tab bar at the bottom, in reach of the thumb */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Nav>{(path) => <TabBar path={path} />}</Nav>
      </nav>
    </div>
  );
}
