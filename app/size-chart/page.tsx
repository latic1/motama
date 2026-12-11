import type { Metadata } from "next";
import { SiteShell } from "../components/SiteShell";
import { SizeChartContent } from "../components/SizeChartContent";

export const metadata: Metadata = {
  title: "Size chart - Mottama",
};

export default function SizeChartPage() {
  return (
    <SiteShell perks={false}>
      <SizeChartContent />
    </SiteShell>
  );
}
