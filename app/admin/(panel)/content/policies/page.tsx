import type { Metadata } from "next";
import { PoliciesEditor } from "../../../_views/Content";

export const metadata: Metadata = { title: "Policies" };

export default function Page() {
  return <PoliciesEditor />;
}
