"use client";

import { createContext, type ReactNode } from "react";
import type { ShopContent } from "../../lib/content";
import type { Catalog } from "./catalog";
import type { Sales } from "./sales";

/** What the admin layout reads from the database. */
export type AdminData = Catalog &
  Sales &
  ShopContent & {
    /** When the server loaded this (see useNow). */
    now: number;
    /** Whether the server has what it needs to send email. */
    emailReady: boolean;
  };

/** Products, collections, orders, customers, delivery zones, content and rates, handed down by the admin layout. */
export const CatalogContext = createContext<AdminData | null>(null);

export function CatalogProvider({ catalog, children }: { catalog: AdminData; children: ReactNode }) {
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}
