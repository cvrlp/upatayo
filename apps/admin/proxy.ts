import { contentPolicy } from "@upatayo/web-security";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { setting } from "@/lib/settings";

export async function proxy(request: NextRequest) {
  const policy = contentPolicy({
    loginServer: setting("LOGIN_ISSUER"),
    mapServer: setting("MAP_STYLE_URL"),
    nonce: crypto.randomUUID(),
  });
  request.headers.set("Content-Security-Policy", policy);

  const response = await auth().beforePage(request);
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api/files/|auth/|_next/|.*\\.[^/]+$).*)"],
};
