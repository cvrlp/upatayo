import { fontVariables, logo, SiteHeader } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import "@upatayo/web-ui/styles.css";

export const metadata: Metadata = {
  title: { default: "upatayo admin", template: "%s | upatayo admin" },
  icons: { icon: logo.src },
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  return (
    <html lang="en" className={fontVariables}>
      <body>
        <SiteHeader />
        <main className="px-edge py-page">{children}</main>
      </body>
    </html>
  );
}
