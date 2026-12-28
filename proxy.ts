import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// A quick first check for the admin: no sign-in cookie, straight to the
// sign-in page. It only looks at the cookie; the real check against the
// database is requireOwner() in app/admin/_lib/owner.ts.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Every admin page except the sign-in page.
  matcher: ["/admin", "/admin/((?!sign-in|accept-invite).*)"],
};
