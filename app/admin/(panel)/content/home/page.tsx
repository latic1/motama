import type { Metadata } from "next";
import { HomeEditor } from "../../../_views/Content";

export const metadata: Metadata = { title: "Home page" };

export default function Page() {
  return <HomeEditor />;
}
