import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "upatayo",
  description: "Find, rent and manage apartments in the Philippines.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="text-ink">
        <main className="mx-auto max-w-160 px-6 py-16">{children}</main>
      </body>
    </html>
  );
}
