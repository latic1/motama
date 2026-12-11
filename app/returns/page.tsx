import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Returns - Mottama",
};

export default function ReturnsPage() {
  return <InfoPageLayout slug="returns" />;
}
