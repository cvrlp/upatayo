import { SiteHeader } from "@upatayo/web-ui";
import type { ReactNode } from "react";
import { AccountLink } from "./account-link";

interface PageFrameProps {
  search?: ReactNode;
  children: ReactNode;
}

export function PageFrame({ search, children }: PageFrameProps) {
  return (
    <>
      <SiteHeader search={search}>
        <AccountLink />
      </SiteHeader>
      <main className="px-edge py-page">{children}</main>
    </>
  );
}
