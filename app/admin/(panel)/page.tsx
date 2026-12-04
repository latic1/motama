import type { Metadata } from "next";
import { Dashboard } from "../_views/Dashboard";

export const metadata: Metadata = { title: "Home" };

export default function AdminHomePage() {
  return <Dashboard />;
}
