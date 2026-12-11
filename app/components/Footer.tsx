import Link from "next/link";
import {
  FacebookIcon,
  InstagramIcon,
  TiktokIcon,
  XLogoIcon,
  YoutubeIcon,
} from "./icons";
import type { SiteInfo } from "../lib/content-types";
import { Logo } from "./Logo";
import { PaymentBadges } from "./PaymentBadges";

const SOCIALS = [
  { key: "facebook", label: "Facebook", icon: FacebookIcon },
  { key: "instagram", label: "Instagram", icon: InstagramIcon },
  { key: "tiktok", label: "TikTok", icon: TiktokIcon },
  { key: "x", label: "X", icon: XLogoIcon },
  { key: "youtube", label: "YouTube", icon: YoutubeIcon },
] as const;

const legal = [
  { label: "Refund policy", href: "/returns" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms of service", href: "/terms-of-service" },
  { label: "Shipping policy", href: "/shipping" },
  { label: "Contact information", href: "/contact" },
  { label: "Photo credits", href: "/photo-credits" },
];

const columns = [
  {
    title: "Shop",
    links: [
      { label: "Women", href: "/women" },
      { label: "Men", href: "/men" },
      { label: "All products", href: "/all-products" },
      { label: "Favourites", href: "/favourites" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "Shipping", href: "/shipping" },
      { label: "Returns & refunds", href: "/returns" },
      { label: "Order cancellation", href: "/order-cancellation" },
      { label: "Payment options", href: "/payment-options" },
      { label: "Size chart", href: "/size-chart" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Our story", href: "/about" },
      { label: "The cloth", href: "/the-cloth" },
      { label: "Meet the weavers", href: "/the-weavers" },
      { label: "Contact", href: "/contact" },
      { label: "My account", href: "/account" },
    ],
  },
];

export function Footer({ socials: links }: { socials: SiteInfo["socials"] }) {
  // Only profiles with a link (Admin → Content → Contact and social) are shown.
  const socials = SOCIALS.map((s) => ({ ...s, href: links[s.key].trim() })).filter((s) => /^https?:\/\//i.test(s.href));
  return (
    <footer className="gutter w-full bg-black pt-16 pb-6 text-white">
      <div className="page-x flex flex-col gap-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-5">
          <div className="col-span-2 flex flex-col items-start gap-4">
            <Logo tone="light" />
            <p className="max-w-[280px] text-sm leading-[1.6] text-white/70">
              Discover timeless pieces for effortless style.
            </p>
            {socials.length > 0 && (
              <ul className="flex items-center gap-2.5">
                {socials.map(({ label, icon: Icon, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Mottama on ${label}`}
                      className="flex size-8 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-80"
                    >
                      <Icon className="size-[18px]" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-4">
              <h2 className="text-sm leading-[1.4] font-medium">{col.title}</h2>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-sm leading-[1.4] text-white/70 transition-colors hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-t border-white/15 pt-6 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3 text-xs text-white/60">
            <p>Copyright © 2026, Mottama.</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {legal.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="underline underline-offset-4 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <PaymentBadges />
        </div>
      </div>
    </footer>
  );
}
