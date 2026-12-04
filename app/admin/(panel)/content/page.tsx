import type { Metadata } from "next";
import { ContentHub } from "../../_views/Content";

export const metadata: Metadata = { title: "Content" };

export default function Page() {
  return <ContentHub />;
}
