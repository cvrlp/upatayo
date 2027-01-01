import {
  Alert,
  mainButton,
  PageTitle,
  SignOutButton,
  Unavailable,
} from "@upatayo/web-ui";
import { Suspense } from "react";
import { currentPerson } from "@/lib/api";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <PageTitle>upatayo admin</PageTitle>
      <Suspense>
        <Welcome searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Welcome({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { signin } = await searchParams;
  const person = await currentPerson();

  if (person.state === "signed-out") {
    return (
      <>
        {signin === "failed" && (
          <Alert>Sign-in did not work. Please try again.</Alert>
        )}
        <a className={mainButton} href="/auth/login">
          Sign in
        </a>
      </>
    );
  }

  return (
    <>
      {person.state === "signed-in" ? (
        <p className="mb-6 text-lg/normal text-quiet">
          Signed in as {person.email}
        </p>
      ) : (
        <Unavailable />
      )}
      <SignOutButton />
    </>
  );
}
