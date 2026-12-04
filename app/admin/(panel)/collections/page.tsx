import type { Metadata } from "next";
import { CollectionList } from "../../_views/Collections";

export const metadata: Metadata = { title: "Collections" };

export default function CollectionsPage() {
  return <CollectionList />;
}
