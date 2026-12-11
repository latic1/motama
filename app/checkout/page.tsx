import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "../components/checkout/Checkout";
import { PageBanner } from "../components/sections";
import { SiteShell } from "../components/SiteShell";
import { loadAddresses, requireCustomer } from "../lib/customer";
import { getDeliveryZones } from "../lib/delivery";
import { deliveryCountries } from "../lib/delivery-types";

export const metadata: Metadata = {
  title: "Checkout - Mottama",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<PageBanner title="Checkout" />}>
        <CheckoutForCustomer />
      </Suspense>
    </SiteShell>
  );
}

/** Checkout needs an account: signed-out shoppers sign in first, then come back. */
async function CheckoutForCustomer() {
  const { user, customer } = await requireCustomer("/checkout");
  const [addresses, zones] = await Promise.all([loadAddresses(customer.id), getDeliveryZones()]);
  return (
    <Checkout
      profile={{ name: customer.name, email: user.email, phone: customer.phone }}
      addresses={addresses}
      zones={zones}
      countries={deliveryCountries(zones)}
    />
  );
}
