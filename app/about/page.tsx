import type { Metadata } from "next";
import { OurStoryContent } from "../components/OurStoryContent";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Our story - Mottama",
  description: "Handwoven fashion from northern Ghana.",
};

export default function OurStoryPage() {
  return (
    <SiteShell perks={false}>
      <OurStoryContent />
    </SiteShell>
  );
}
