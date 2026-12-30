import Image from "next/image";
import Link from "next/link";
import logo from "@/app/icon.svg";
import { currentPerson } from "@/lib/api";
import { mainButton } from "./buttons";

export async function SiteHeader() {
  const person = await currentPerson();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-edge py-4">
      <Link
        className="inline-flex items-center gap-2 font-display text-2xl leading-none font-extrabold tracking-[-0.045em]"
        href="/"
      >
        <Image src={logo} alt="" loading="eager" />
        upatayo
      </Link>
      {person.state === "signed-out" ? (
        <a className={mainButton} href="/auth/login">
          Sign in
        </a>
      ) : (
        <Link className={mainButton} href="/account">
          Account
        </Link>
      )}
    </header>
  );
}
