import { getAuth } from "../../../lib/auth";

// Better Auth's endpoints: sign in, sign out, session and so on, under /api/auth.
export const GET = (request: Request) => getAuth().handler(request);
export const POST = (request: Request) => getAuth().handler(request);
