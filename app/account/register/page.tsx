import type { Metadata } from "next";
import { RegisterForm } from "../../components/account/AuthForms";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Create account - Mottama",
  robots: { index: false },
};

export default function RegisterPage() {
  return (
    <SiteShell perks={false}>
      <RegisterForm />
    </SiteShell>
  );
}
