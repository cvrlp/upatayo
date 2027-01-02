import { mainButton, PageTitle } from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";

const title = "This home is no longer available";

export const metadata: Metadata = { title };

export default function HomeNotFound() {
  return (
    <PageFrame>
      <PageTitle>{title}</PageTitle>
      <p className="mb-6 text-lg/normal text-quiet">
        It may be rented, or the landlord may have taken it down.
      </p>
      <Link className={mainButton} href="/">
        See other homes
      </Link>
    </PageFrame>
  );
}
