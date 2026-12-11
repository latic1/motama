"use client";

import { LinkList } from "../_components/LinkList";
import { SignOutButton } from "../_components/SignOutButton";
import { PageHeader } from "../_components/ui";

/** Phone only: everything that doesn't fit in the tab bar. */
export function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <LinkList
        items={[
          { href: "/admin/collections", title: "Collections", hint: "Women, Men and new drops" },
          { href: "/admin/content", title: "Content", hint: "Policies, size charts, home page, story pages" },
          { href: "/admin/settings", title: "Settings", hint: "Currencies, delivery, payments, messages" },
        ]}
      />
      <SignOutButton className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center rounded-[2px] border border-black/10 bg-white text-[16px] font-medium hover:underline disabled:opacity-50">
        Sign out
      </SignOutButton>
    </>
  );
}
