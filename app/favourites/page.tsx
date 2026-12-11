import type { Metadata } from "next";
import { FavouritesList } from "../components/FavouritesList";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "Favourites - Mottama",
};

export default function FavouritesPage() {
  return (
    <SiteShell perks={false}>
      <FavouritesList />
    </SiteShell>
  );
}
