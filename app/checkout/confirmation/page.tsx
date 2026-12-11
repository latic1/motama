import type { Metadata } from "next";
import { CheckoutConfirmation } from "../../components/checkout/Checkout";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Order confirmed - Mottama",
  robots: { index: false },
};

export default function CheckoutConfirmationPage() {
  return (
    <SiteShell perks={false}>
      <CheckoutConfirmation />
    </SiteShell>
  );
}
