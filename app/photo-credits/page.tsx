import type { Metadata } from "next";
import { PhotoCreditsContent } from "../components/PhotoCreditsContent";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Photo credits - Mottama",
};

export default function PhotoCreditsPage() {
  return (
    <SiteShell perks={false}>
      <PhotoCreditsContent />
    </SiteShell>
  );
}
