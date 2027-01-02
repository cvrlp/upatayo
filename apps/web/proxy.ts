import { contentPolicy } from "@upatayo/web-security";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { openHome } from "@/lib/home";
import { setting } from "@/lib/settings";

export async function proxy(request: NextRequest) {
  const policy = contentPolicy({
    loginServer: setting("LOGIN_ISSUER"),
    mapServer: setting("MAP_STYLE_URL"),
  });

  const response = (await isForGoneHome(request))
    ? NextResponse.rewrite(new URL("/homes/gone", request.url), { request })
    : await auth().beforePage(request);
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

async function isForGoneHome({ headers, nextUrl }: NextRequest) {
  const id = nextUrl.pathname.match(/^\/homes\/([^/]+)$/)?.[1];
  const isLoadingInsideThePage = headers.get("sec-fetch-dest") === "empty";
  if (!id || isLoadingInsideThePage) return false;

  return (await openHome(id)).state === "gone";
}

export const config = {
  matcher: ["/((?!api/uploads/|auth/|_next/|.*\\.[^/]+$).*)"],
};
