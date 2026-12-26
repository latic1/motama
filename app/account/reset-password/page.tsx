import type { Metadata } from "next";
import { ResetPasswordForm } from "../../components/account/AuthForms";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Choose a new password - Mottama",
  robots: { index: false },
  // The address holds the reset link's secret: don't pass it on to other sites.
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <SiteShell perks={false}>
      <ResetPasswordForm />
    </SiteShell>
  );
}
