import type { Metadata } from "next";
import { SignInForm } from "../../components/account/AuthForms";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Sign in - Mottama",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <SiteShell perks={false}>
      <SignInForm />
    </SiteShell>
  );
}
