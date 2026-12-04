import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionEditorRoute } from "../../../_views/Collections";

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage() {
  return (
    <Suspense>
      <CollectionEditorRoute />
    </Suspense>
  );
}
