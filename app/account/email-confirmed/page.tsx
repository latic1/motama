import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailConfirmed } from "../../components/account/AuthForms";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Confirm your email - Mottama",
  robots: { index: false },
};

// Where the link in the "confirm your email" message ends up.
export default function EmailConfirmedPage(props: PageProps<"/account/email-confirmed">) {
  return (
    <SiteShell perks={false}>
      <Suspense>
        <Outcome searchParams={props.searchParams} />
      </Suspense>
    </SiteShell>
  );
}

async function Outcome({ searchParams }: Pick<PageProps<"/account/email-confirmed">, "searchParams">) {
  return <EmailConfirmed failed={(await searchParams).error !== undefined} />;
}
