"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "../../lib/auth-client";

export function SignOutButton(props: Pick<ComponentProps<typeof Button>, "variant" | "className" | "children">) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      {...props}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signOut();
        router.replace("/admin/sign-in");
        router.refresh();
      }}
    />
  );
}
