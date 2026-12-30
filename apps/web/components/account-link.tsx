import { mainButton } from "@upatayo/web-ui";
import Link from "next/link";
import { currentPerson } from "@/lib/api";

export async function AccountLink() {
  const person = await currentPerson();

  if (person.state === "signed-out") {
    return (
      <a className={mainButton} href="/auth/login">
        Sign in
      </a>
    );
  }

  return (
    <Link className={mainButton} href="/account">
      Account
    </Link>
  );
}
