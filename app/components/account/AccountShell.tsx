"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { authClient } from "../../lib/auth-client";
import { PageBanner } from "../sections";

const tabs = [
  { label: "Overview", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Profile", href: "/account/profile" },
  { label: "Addresses", href: "/account/addresses" },
];

/** Account area frame: title band, tabs and sign-out. Pages check sign-in on the server. */
export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  return (
    <>
      <PageBanner title="My account" />
      <nav aria-label="Account" className="gutter w-full border-b border-surface">
        <div className="page-x flex items-center justify-between gap-4">
          <ul className="-mb-px flex gap-6 overflow-x-auto">
            {tabs.map((t) => {
              const current = pathname === t.href;
              return (
                <li key={t.href} className="shrink-0">
                  <Link
                    href={t.href}
                    aria-current={current ? "page" : undefined}
                    className={`block border-b-2 py-4 text-sm transition-colors ${
                      current
                        ? "border-black font-medium text-black"
                        : "border-transparent text-black/60 hover:text-black"
                    }`}
                  >
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              await authClient.signOut();
              router.push("/");
              router.refresh();
            }}
            className="shrink-0 cursor-pointer text-sm text-black/60 underline-offset-4 hover:text-black hover:underline"
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </nav>
      <section className="gutter w-full pt-10 pb-20">
        <div className="page-x">{children}</div>
      </section>
    </>
  );
}

/** Shown while an account page loads its details. */
export function AccountLoading() {
  return (
    <>
      <PageBanner title="My account" />
      <section className="gutter w-full pt-10 pb-20" aria-busy="true">
        <p className="page-x text-sm text-muted" role="status">
          Loading your account…
        </p>
      </section>
    </>
  );
}
