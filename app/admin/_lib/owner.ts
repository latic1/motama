import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "../../lib/auth";

/**
 * The signed-in owner, checked against the database. Sends anyone else to the
 * sign-in page. Call it in every admin layout, page, server action and route
 * that reads or changes shop data: proxy.ts only checks a cookie exists.
 */
export const requireOwner = cache(async () => {
  // Read the request first: at build time this stops here (the page is filled
  // in per visit), so sign-in is never set up without its settings.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/admin/sign-in");
  const role = (session.user as typeof session.user & { role?: "customer" | "owner" | "staff" }).role;
  if (role !== "owner" && role !== "staff") redirect("/admin/sign-in?denied=1");
  return { ...session.user, role } as typeof session.user & { role: "owner" | "staff" };
});
