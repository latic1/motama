import "server-only";

import { getDeliveryZones } from "../../lib/delivery";
import { deliveryCountries } from "../../lib/delivery-types";
import { loadAddresses, loadOrders, requireCustomer } from "../../lib/customer";
import { AccountAddresses, AccountOrders, AccountOverview, AccountProfile } from "./AccountPages";
import { AccountShell } from "./AccountShell";

// The account pages, read from the database for whoever is signed in.
// Signed-out visitors are sent to sign in, and come back here afterwards.

function profileOf({ user, customer }: Awaited<ReturnType<typeof requireCustomer>>) {
  return { name: customer.name, email: user.email, phone: customer.phone };
}

export async function OverviewRoute() {
  const signedIn = await requireCustomer("/account");
  const [orders, addresses] = await Promise.all([loadOrders(signedIn.customer.id), loadAddresses(signedIn.customer.id)]);
  return (
    <AccountShell>
      <AccountOverview
        profile={profileOf(signedIn)}
        emailConfirmed={signedIn.user.emailVerified}
        latest={orders[0]}
        defaultAddress={addresses.find((a) => a.isDefault)}
      />
    </AccountShell>
  );
}

export async function OrdersRoute() {
  const signedIn = await requireCustomer("/account/orders");
  return (
    <AccountShell>
      <AccountOrders orders={await loadOrders(signedIn.customer.id)} />
    </AccountShell>
  );
}

export async function ProfileRoute() {
  const signedIn = await requireCustomer("/account/profile");
  return (
    <AccountShell>
      <AccountProfile profile={profileOf(signedIn)} />
    </AccountShell>
  );
}

export async function AddressesRoute() {
  const signedIn = await requireCustomer("/account/addresses");
  const [addresses, zones] = await Promise.all([loadAddresses(signedIn.customer.id), getDeliveryZones()]);
  return (
    <AccountShell>
      <AccountAddresses addresses={addresses} countries={deliveryCountries(zones)} defaultName={signedIn.customer.name} />
    </AccountShell>
  );
}
