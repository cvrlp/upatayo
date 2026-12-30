import type { Metadata } from "next";
import Link from "next/link";
import { quietButton } from "@/components/buttons";
import { PageTitle } from "@/components/page-title";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <>
      <PageTitle>Page not found</PageTitle>
      <p className="mb-6 text-lg/normal text-quiet">
        Check the address, or start again from the home page.
      </p>
      <Link className={quietButton} href="/">
        Go to the home page
      </Link>
    </>
  );
}
