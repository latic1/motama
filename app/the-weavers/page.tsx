import type { Metadata } from "next";
import { TheWeaversContent } from "../components/TheWeaversContent";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Meet the weavers - Mottama",
  description: "The women weavers of northern Ghana behind Mottama.",
};

export default function TheWeaversPage() {
  return (
    <SiteShell perks={false}>
      <TheWeaversContent />
    </SiteShell>
  );
}
