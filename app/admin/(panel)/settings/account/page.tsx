import type { Metadata } from "next";
import { AccountSettings } from "../../../_views/Settings";

export const metadata: Metadata = { title: "Your account" };

export default function Page() {
  return <AccountSettings />;
}
