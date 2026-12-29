"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { useAdmin } from "../_lib/store";
import { SignOutButton } from "./SignOutButton";
import {
  ExternalIcon,
  GearIcon,
  HomeIcon,
  MenuIcon,
  OrdersIcon,
  SignOutIcon,
  StackIcon,
  TagIcon,
  TextIcon,
  UsersIcon,
} from "./icons";

type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: "/admin", label: "Home", icon: HomeIcon },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon },
  { href: "/admin/products", label: "Products", icon: TagIcon },
  { href: "/admin/collections", label: "Collections", icon: StackIcon },
  { href: "/admin/customers", label: "Customers", icon: UsersIcon },
  { href: "/admin/team", label: "Team", icon: UsersIcon },
  { href: "/admin/content", label: "Content", icon: TextIcon },
  { href: "/admin/settings", label: "Settings", icon: GearIcon },
];

// Phone tab bar: the four daily jobs, and everything else under More.
const TABS: NavItem[] = [NAV[0], NAV[1], NAV[2], NAV[4], { href: "/admin/more", label: "More", icon: MenuIcon }];
const UNDER_MORE = ["/admin/collections", "/admin/team", "/admin/content", "/admin/settings", "/admin/more"];

const isActive = (path: string | null, href: string) =>
  !!path && (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

function useToConfirm() {
  const { orders } = useAdmin();
  return orders.filter((o) => !o.cancelled && (o.stage === "new" || o.payment.status === "awaiting")).length;
}

function SideNav({ path }: { path: string | null }) {
  const toConfirm = useToConfirm();
  return (
    <SidebarMenu>
      {NAV.map(({ href, label, icon: Icon }) => {
        const on = isActive(path, href);
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton asChild isActive={on} className="h-9">
              <Link href={href} aria-current={on ? "page" : undefined}>
                <Icon />
                <span>{label}</span>
              </Link>
            </SidebarMenuButton>
            {href === "/admin/orders" && toConfirm > 0 && (
              <SidebarMenuBadge className="top-2! bg-ribbon">{toConfirm}</SidebarMenuBadge>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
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
                on ? "font-semibold text-black" : "text-muted-foreground"
              }`}
            >
              {on && <span className="absolute top-0 h-[3px] w-8 bg-black" />}
              <Icon className="size-6" />
              {label}
              {href === "/admin/orders" && toConfirm > 0 && (
                <Badge className="absolute top-2 left-1/2 ml-2 min-w-5 bg-ribbon px-1 text-black tabular-nums">{toConfirm}</Badge>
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
      <span className="text-[12px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Admin</span>
    </Link>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider className="flex-col bg-muted/50 lg:flex-row">
      {/* Desktop and tablet-landscape: menu on the left */}
      <Sidebar collapsible="none" className="sticky top-0 hidden h-dvh shrink-0 border-r lg:flex">
        <SidebarHeader className="px-4 py-6">
          <Wordmark />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <nav aria-label="Admin">
                <Nav>{(path) => <SideNav path={path} />}</Nav>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="pb-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-9">
                <Link href="/">
                  <ExternalIcon />
                  <span>View the shop</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SignOutButton variant="ghost" className="w-full justify-start gap-2 px-2! font-normal">
                <SignOutIcon />
                Sign out
              </SignOutButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      {/* Phone: slim top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden">
        <Wordmark />
        <Link href="/" className="flex h-11 items-center gap-1.5 text-sm text-muted-foreground">
          View shop
          <ExternalIcon className="size-4" />
        </Link>
      </header>

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="border-b bg-ribbon px-4 py-2 text-[13px] leading-snug md:px-8">
          <strong className="font-semibold">Partly connected.</strong> Products, orders, customers, delivery, content,
          currencies and email settings are live. Payment settings are still samples kept in this browser, and no
          payments are taken.
        </p>
        <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pt-5 pb-28 md:px-8 md:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Phone: tab bar at the bottom, in reach of the thumb */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Nav>{(path) => <TabBar path={path} />}</Nav>
      </nav>
    </SidebarProvider>
  );
}
