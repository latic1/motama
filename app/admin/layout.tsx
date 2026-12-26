import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { template: "%s · Mottama admin", default: "Mottama admin" },
  // The admin must never show up in search results.
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  // data-admin switches on shadcn's base styles (globals.css).
  return (
    <div data-admin className="contents">
      {children}
    </div>
  );
}
