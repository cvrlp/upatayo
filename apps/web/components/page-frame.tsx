import { SiteHeader } from "@upatayo/web-ui";
import { type ReactNode, Suspense } from "react";
import { AccountLink } from "./account-link";

interface PageFrameProps {
  search?: ReactNode;
  children: ReactNode;
}

export function PageFrame({ search, children }: PageFrameProps) {
  return (
    <>
      <SiteHeader search={search}>
        <Suspense fallback={<div className="h-12" />}>
          <AccountLink />
        </Suspense>
      </SiteHeader>
      <main className="px-edge py-page">{children}</main>
    </>
  );
}
