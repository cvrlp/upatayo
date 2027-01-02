import { createAuth } from "@upatayo/web-auth";
import { setting } from "./settings";

let shared: ReturnType<typeof createAuth> | undefined;

export function auth() {
  shared ??= createAuth({
    issuer: setting("LOGIN_ISSUER"),
    clientId: setting("LOGIN_CLIENT_ID"),
    clientSecret: setting("LOGIN_CLIENT_SECRET"),
    appUrl: setting("APP_URL"),
    cookiePrefix: "up_web",
    cookieSecret: setting("COOKIE_SECRET"),
    privatePaths: ["/account", "/landlord"],
  });
  return shared;
}
