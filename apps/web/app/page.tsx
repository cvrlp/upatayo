import { Alert, PageTitle, Unavailable } from "@upatayo/web-ui";
import { currentPerson } from "@/lib/api";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { signin } = await searchParams;
  const person = await currentPerson();

  return (
    <>
      <PageTitle>
        Find, rent and manage apartments in the Philippines.
      </PageTitle>
      {person.state === "unavailable" && <Unavailable />}
      {person.state === "signed-out" && signin === "failed" && (
        <Alert>Sign-in did not work. Please try again.</Alert>
      )}
    </>
  );
}
