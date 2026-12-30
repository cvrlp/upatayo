import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export function proxy(request: NextRequest) {
  return auth().refreshIfNeeded(request);
}

export const config = {
  matcher: ["/((?!auth/|_next/|.*\\.[^/]+$).*)"],
};
