import { fontVariables, logo } from "@upatayo/web-ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@upatayo/web-ui/styles.css";
import { Messages } from "@/components/messages";
import { StartSaved } from "@/components/start-saved";
import { savedHomeIds } from "@/lib/saved";

export const metadata: Metadata = {
  title: { default: "upatayo", template: "%s | upatayo" },
  description: "Find, rent and manage apartments in the Philippines.",
  icons: { icon: logo.src },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fontVariables} scroll-pt-24 scroll-pb-36`}>
      <body>
        {children}
        <StartSaved ids={savedHomeIds()} />
        <Messages />
      </body>
    </html>
  );
}
