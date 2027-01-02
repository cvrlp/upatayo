import { SiteHeader } from "@upatayo/web-ui";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AccountLink } from "./account-link";
import { PhoneBar, type Tab } from "./phone-bar";

const layouts = {
  page: { frame: "contents", main: "px-edge py-page max-md:pb-32" },
  photos: { frame: "contents", main: "px-edge pb-page" },
  map: {
    frame: "max-lg:flex max-lg:h-dvh max-lg:flex-col",
    main: "flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-9 lg:px-edge lg:pt-6 lg:pb-page",
  },
};

interface PageFrameProps {
  search?: ReactNode;
  layout?: keyof typeof layouts;
  tab?: Tab;
  children: ReactNode;
}

export function PageFrame({
  search,
  layout = "page",
  tab,
  children,
}: PageFrameProps) {
  const { frame, main } = layouts[layout];
  const hasPhoneBar = layout === "page";

  return (
    <div className={frame}>
      <SiteHeader search={search} hiddenOnPhones={layout === "photos"}>
        <div className="flex items-center gap-1">
          <a
            className={`inline-flex min-h-12 items-center rounded-full px-5 font-semibold whitespace-nowrap hover:bg-soft ${hasPhoneBar ? "max-md:-mr-5 md:max-lg:hidden" : "max-lg:hidden"}`}
            href="/landlord"
          >
            List your home
          </a>
          <Link
            className="inline-flex min-h-12 items-center rounded-full px-5 font-semibold hover:bg-soft max-md:hidden"
            href="/saved"
          >
            Saved
          </Link>
          <div className={hasPhoneBar ? "max-md:hidden" : ""}>
            <Suspense fallback={<div className="h-12 w-25" />}>
              <AccountLink />
            </Suspense>
          </div>
        </div>
      </SiteHeader>
      <main className={main}>{children}</main>
      {hasPhoneBar && <PhoneBar tab={tab} />}
    </div>
  );
}
