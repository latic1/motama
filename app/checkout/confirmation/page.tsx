import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Confirmed } from "../../components/checkout/Checkout";
import { PageBanner } from "../../components/sections";
import { SiteShell } from "../../components/SiteShell";
import { loadOrders, requireCustomer } from "../../lib/customer";

export const metadata: Metadata = {
  title: "Order placed - Mottama",
  robots: { index: false },
};

export default function CheckoutConfirmationPage(props: PageProps<"/checkout/confirmation">) {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<PageBanner title="Order placed" />}>
        <Confirmation searchParams={props.searchParams} />
      </Suspense>
    </SiteShell>
  );
}

/** Only the customer who placed the order can see it here. */
async function Confirmation({ searchParams }: { searchParams: PageProps<"/checkout/confirmation">["searchParams"] }) {
  const { order } = await searchParams;
  const number = Number(order);
  const { customer } = await requireCustomer(`/checkout/confirmation?order=${Number.isInteger(number) ? number : ""}`);
  const [found] = Number.isInteger(number) ? await loadOrders(customer.id, number) : [];
  if (!found) {
    return (
      <>
        <PageBanner title="Order placed" />
        <section className="gutter flex w-full flex-col items-center gap-5 pt-20 pb-24 text-center">
          <p className="text-base text-black/70">There&apos;s no order to show here.</p>
          <Link href="/account/orders" className="underline underline-offset-4">
            See your orders
          </Link>
        </section>
      </>
    );
  }
  return <Confirmed order={found} />;
}
