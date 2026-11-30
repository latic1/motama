import type { Metadata } from "next";
import { TheClothContent } from "../components/TheClothContent";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "The cloth - Motama",
  description: "How the handwoven cloth behind Motama is made.",
};

export default function TheClothPage() {
  return (
    <SiteShell perks={false}>
      <TheClothContent />
    </SiteShell>
  );
}
