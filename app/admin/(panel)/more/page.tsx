import type { Metadata } from "next";
import { MorePage } from "../../_views/More";

export const metadata: Metadata = { title: "More" };

export default function Page() {
  return <MorePage />;
}
