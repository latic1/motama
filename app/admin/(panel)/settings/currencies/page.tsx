import type { Metadata } from "next";
import { CurrencySettings } from "../../../_views/Settings";

export const metadata: Metadata = { title: "Currencies" };

export default function Page() {
  return <CurrencySettings />;
}
