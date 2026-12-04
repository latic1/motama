import type { Metadata } from "next";
import { SettingsHub } from "../../_views/Settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsHub />;
}
