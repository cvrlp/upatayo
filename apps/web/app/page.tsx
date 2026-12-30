import Link from "next/link";
import { Alert } from "@/components/alert";
import { mainButton } from "@/components/buttons";
import { PageTitle } from "@/components/page-title";
import { SignOutButton } from "@/components/sign-out-button";
import { Unavailable } from "@/components/unavailable";
import { currentPerson } from "@/lib/api";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { signin } = await searchParams;
  const person = await currentPerson();

  return (
    <>
      <PageTitle>upatayo</PageTitle>
      <p className="my-4">
        Find, rent and manage apartments in the Philippines.
      </p>
      {person.state === "unavailable" && <Unavailable />}
      {person.state === "signed-out" && (
        <>
          {signin === "failed" && (
            <Alert>Sign-in did not work. Please try again.</Alert>
          )}
          <a className={mainButton} href="/auth/login">
            Sign in
          </a>
        </>
      )}
      {person.state === "signed-in" && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className={mainButton} href="/account">
            Your account
          </Link>
          <SignOutButton />
        </div>
      )}
    </>
  );
}
