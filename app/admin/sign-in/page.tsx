import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "../_views/SignIn";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  // SignIn reads ?denied from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <SignIn />
    </Suspense>
  );
}
