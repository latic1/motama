"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { PageBanner } from "../sections";
import { accounts, useAccount, type Account } from "./account-store";

const tabs = [
  { label: "Overview", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Profile", href: "/account/profile" },
  { label: "Addresses", href: "/account/addresses" },
];

/** Account area frame: title band, tabs, and a redirect to sign-in when signed out. */
export function AccountShell({ children }: { children: (account: Account) => ReactNode }) {
  const { ready, account } = useAccount();
  const pathname = usePathname();
  const router = useRouter();
  // Set while signing out, so the signed-out redirect below doesn't override
  // the trip to the home page.
  const signingOut = useRef(false);

  useEffect(() => {
    if (ready && !account && !signingOut.current) {
      router.replace(`/account/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [ready, account, pathname, router]);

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
          {account && (
            <button
              type="button"
              onClick={() => {
                signingOut.current = true;
                accounts.signOut();
                router.push("/");
              }}
              className="shrink-0 cursor-pointer text-sm text-black/60 underline-offset-4 hover:text-black hover:underline"
            >
              Sign out
            </button>
          )}
        </div>
      </nav>
      <section className="gutter w-full pt-10 pb-20">
        <div className="page-x">
          {account ? (
            children(account)
          ) : (
            <p className="text-sm text-muted" role="status">
              Loading your account…
            </p>
          )}
        </div>
      </section>
    </>
  );
}
