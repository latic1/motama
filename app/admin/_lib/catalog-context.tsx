"use client";

import { createContext, type ReactNode } from "react";
import type { Catalog } from "./catalog";
import type { Sales } from "./sales";

/** What the admin layout reads from the database. */
export type AdminData = Catalog & Sales;

/** Products, collections, orders, customers and delivery zones, handed down by the admin layout. */
export const CatalogContext = createContext<AdminData | null>(null);

export function CatalogProvider({ catalog, children }: { catalog: AdminData; children: ReactNode }) {
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}
