import type { Metadata } from "next";
import { ContactForm } from "../components/ContactForm";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Contact - Mottama",
};

export default function ContactPage() {
  return (
    <InfoPageLayout slug="contact">
      <ContactForm />
    </InfoPageLayout>
  );
}
