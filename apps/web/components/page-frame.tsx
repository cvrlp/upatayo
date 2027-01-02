import { SiteHeader } from "@upatayo/web-ui";
import { type ReactNode, Suspense } from "react";
import { AccountLink } from "./account-link";

interface PageFrameProps {
  search?: ReactNode;
  photosFirst?: boolean;
  children: ReactNode;
}

export function PageFrame({
  search,
  photosFirst = false,
  children,
}: PageFrameProps) {
  return (
    <>
      <SiteHeader search={search} hiddenOnPhones={photosFirst}>
        <Suspense fallback={<div className="h-12" />}>
          <AccountLink />
        </Suspense>
      </SiteHeader>
      <main className={photosFirst ? "px-edge pb-page" : "px-edge py-page"}>
        {children}
      </main>
    </>
  );
}
