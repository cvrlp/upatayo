import type { Metadata } from "next";
import { Wix_Madefor_Display, Wix_Madefor_Text } from "next/font/google";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const display = Wix_Madefor_Display({
  subsets: ["latin"],
  variable: "--font-wix-display",
});
const text = Wix_Madefor_Text({
  subsets: ["latin"],
  variable: "--font-wix-text",
});

export const metadata: Metadata = {
  title: { default: "upatayo", template: "%s | upatayo" },
  description: "Find, rent and manage apartments in the Philippines.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <SiteHeader />
        <main className="px-edge py-page">{children}</main>
      </body>
    </html>
  );
}
