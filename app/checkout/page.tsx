import type { Metadata } from "next";
import { Checkout } from "../components/checkout/Checkout";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Checkout - Motama",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <SiteShell perks={false}>
      <Checkout />
    </SiteShell>
  );
}
