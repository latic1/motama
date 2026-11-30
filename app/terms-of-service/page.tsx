import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Terms of service - Motama",
};

export default function TermsOfServicePage() {
  return <InfoPageLayout slug="terms-of-service" />;
}
