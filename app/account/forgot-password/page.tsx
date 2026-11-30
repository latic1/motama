import type { Metadata } from "next";
import { ForgotPasswordForm } from "../../components/account/AuthForms";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Reset password - Motama",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <SiteShell perks={false}>
      <ForgotPasswordForm />
    </SiteShell>
  );
}
