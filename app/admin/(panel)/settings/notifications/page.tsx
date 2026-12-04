import type { Metadata } from "next";
import { NotificationSettings } from "../../../_views/Settings";

export const metadata: Metadata = { title: "Messages to customers" };

export default function Page() {
  return <NotificationSettings />;
}
