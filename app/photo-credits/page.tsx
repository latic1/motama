import type { Metadata } from "next";
import { PhotoCreditsContent } from "../components/PhotoCreditsContent";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Photo credits - Motama",
};

export default function PhotoCreditsPage() {
  return (
    <SiteShell perks={false}>
      <PhotoCreditsContent />
    </SiteShell>
  );
}
