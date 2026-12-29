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
          { href: "/admin/team", title: "Team", hint: "Invite staff and owners" },
          { href: "/admin/content", title: "Content", hint: "Policies, size charts, home page, story pages" },
          { href: "/admin/settings", title: "Settings", hint: "Currencies, delivery, payments, messages" },
        ]}
      />
      <SignOutButton variant="outline" className="mt-4 w-full">
        Sign out
      </SignOutButton>
    </>
  );
}
