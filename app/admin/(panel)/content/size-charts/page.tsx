import type { Metadata } from "next";
import { SizeChartsEditor } from "../../../_views/Content";

export const metadata: Metadata = { title: "Size charts" };

export default function Page() {
  return <SizeChartsEditor />;
}
