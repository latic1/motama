"use client";

import { createContext, type ReactNode } from "react";
import type { Catalog } from "./catalog";

/** Products and collections from the database, handed down by the admin layout. */
export const CatalogContext = createContext<Catalog | null>(null);

export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}
