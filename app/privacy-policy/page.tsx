import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Privacy policy - Motama",
};

export default function PrivacyPolicyPage() {
  return <InfoPageLayout slug="privacy-policy" />;
}
