import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Privacy policy - Mottama",
};

export default function PrivacyPolicyPage() {
  return <InfoPageLayout slug="privacy-policy" />;
}
