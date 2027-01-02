import { SiteHeader } from "@upatayo/web-ui";
import { type ReactNode, Suspense } from "react";
import { AccountLink } from "./account-link";

const layouts = {
  page: { frame: "contents", main: "px-edge py-page" },
  photos: { frame: "contents", main: "px-edge pb-page" },
  map: {
    frame: "max-lg:flex max-lg:h-dvh max-lg:flex-col",
    main: "flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-9 lg:px-edge lg:pt-6 lg:pb-page",
  },
};

interface PageFrameProps {
  search?: ReactNode;
  layout?: keyof typeof layouts;
  children: ReactNode;
}

export function PageFrame({
  search,
  layout = "page",
  children,
}: PageFrameProps) {
  const { frame, main } = layouts[layout];

  return (
    <div className={frame}>
      <SiteHeader search={search} hiddenOnPhones={layout === "photos"}>
        <Suspense fallback={<div className="h-12" />}>
          <AccountLink />
        </Suspense>
      </SiteHeader>
      <main className={main}>{children}</main>
    </div>
  );
}
