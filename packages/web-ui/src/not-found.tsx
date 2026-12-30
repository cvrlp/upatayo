import Link from "next/link";
import { quietButton } from "./buttons";
import { PageTitle } from "./page-title";

export function NotFound() {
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
