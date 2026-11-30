import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ShippingCards } from "./sections";

/** Header on top; perks and footer below — shared by every page. */
export function SiteShell({
  children,
  perks = true,
}: {
  children: ReactNode;
  /** Product pages leave out the shipping/returns perks row. */
  perks?: boolean;
}) {
  return (
    <div className="flex w-full flex-1 flex-col bg-white">
      <Header />
      <main className="flex w-full flex-col">{children}</main>
      {perks && <ShippingCards />}
      <Footer />
    </div>
  );
}
