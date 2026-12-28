import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInvite } from "./AcceptInvite";

export const metadata: Metadata = { title: "Accept admin invitation" };

export default function Page(props: PageProps<"/admin/accept-invite">) {
  return (
    <Suspense>
      <Invitation searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Invitation({ searchParams }: Pick<PageProps<"/admin/accept-invite">, "searchParams">) {
  const { token } = await searchParams;
  return <AcceptInvite token={typeof token === "string" ? token : ""} />;
}
