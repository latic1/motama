import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronIcon } from "./icons";

/** A list of big tappable rows leading to sub-pages (Content, Settings, More). */
export function LinkList({ items }: { items: { href: string; title: string; hint: string; aside?: ReactNode }[] }) {
  return (
    <ul className="divide-y divide-black/10 rounded-[2px] border border-black/10 bg-white">
      {items.map((it) => (
        <li key={it.href}>
          <Link href={it.href} className="group flex min-h-16 items-center gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[16px] font-medium group-hover:underline">{it.title}</span>
              <span className="text-[14px] leading-snug text-muted">{it.hint}</span>
            </div>
            {it.aside}
            <ChevronIcon className="size-4 shrink-0 text-black/30" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
