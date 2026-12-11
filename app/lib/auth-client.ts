"use client";

import { createAuthClient } from "better-auth/react";

/** Talks to Better Auth at /api/auth on this site. */
export const authClient = createAuthClient();
