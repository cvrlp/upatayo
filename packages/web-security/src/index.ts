export const securityHeaders = Object.entries({
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
}).map(([key, value]) => ({ key, value }));

export function photosFrom(photosUrl: string | undefined) {
  return {
    remotePatterns: photosUrl ? [new URL(`${photosUrl}/**`)] : [],
    dangerouslyAllowLocalIP: photosUrl?.startsWith("http://"),
    maximumRedirects: 0,
  };
}

interface ContentPolicyOptions {
  loginServer: string;
  mapServer?: string;
  nonce?: string;
}

export function contentPolicy({
  loginServer,
  mapServer,
  nonce,
}: ContentPolicyOptions) {
  const scripts = nonce
    ? `'nonce-${nonce}' 'strict-dynamic'`
    : "'self' 'unsafe-inline'";
  const isDevelopment = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",
    `script-src ${scripts}${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    ...(mapServer
      ? [
          `connect-src 'self' ${new URL(mapServer).origin}`,
          "img-src 'self' blob: data:",
          "worker-src 'self'",
        ]
      : []),
    "object-src 'none'",
    "base-uri 'none'",
    `form-action 'self' ${new URL(loginServer).origin}`,
    "frame-ancestors 'none'",
  ].join("; ");
}
