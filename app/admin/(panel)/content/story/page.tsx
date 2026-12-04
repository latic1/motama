import type { Metadata } from "next";
import { StoryEditor } from "../../../_views/Content";

export const metadata: Metadata = { title: "Story pages" };

export default function Page() {
  return <StoryEditor />;
}
