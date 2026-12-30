import { fontVariables, logo, SiteHeader } from "@upatayo/web-ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountLink } from "@/components/account-link";
import "@upatayo/web-ui/styles.css";

export const metadata: Metadata = {
  title: { default: "upatayo", template: "%s | upatayo" },
  description: "Find, rent and manage apartments in the Philippines.",
  icons: { icon: logo.src },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <SiteHeader>
          <AccountLink />
        </SiteHeader>
        <main className="px-edge py-page">{children}</main>
      </body>
    </html>
  );
}
