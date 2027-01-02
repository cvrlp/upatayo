import Link from "next/link";
import { type ComponentProps, type ReactNode, Suspense } from "react";
import { currentPerson } from "@/lib/api";
import { HeartIcon, HouseIcon, PersonIcon } from "./icons";

export type Tab = "homes" | "saved" | "account";

const icon = "w-6.5 stroke-[1.8]";
const iconOff = `${icon} fill-none stroke-current`;
const iconOn = `${icon} fill-current stroke-current`;
const tabShape =
  "grid h-16 content-center justify-items-center gap-0.5 text-[0.8125rem]/normal font-semibold -outline-offset-3";
const tabOff = `${tabShape} text-quiet`;
const tabOn = `${tabShape} text-accent`;

export function PhoneBar({ tab }: { tab?: Tab }) {
  const look = (name: Tab): ComponentProps<"a"> =>
    name === tab
      ? { className: tabOn, "aria-current": "page" }
      : { className: tabOff };
  const iconFor = (name: Tab) => (name === tab ? iconOn : iconOff);
  const account = <PersonIcon className={iconFor("account")} />;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-white md:hidden"
      aria-label="Main"
    >
      <Link {...look("homes")} href="/">
        <HouseIcon className={iconFor("homes")} />
        Homes
      </Link>
      <Link {...look("saved")} href="/saved">
        <HeartIcon className={iconFor("saved")} />
        Saved
      </Link>
      <Suspense fallback={<span className={tabOff}>{account}Account</span>}>
        <AccountTab look={look("account")} icon={account} />
      </Suspense>
    </nav>
  );
}

interface AccountTabProps {
  look: ComponentProps<"a">;
  icon: ReactNode;
}

async function AccountTab({ look, icon }: AccountTabProps) {
  const person = await currentPerson();

  return person.state === "signed-out" ? (
    <a {...look} href="/auth/login">
      {icon}
      Sign in
    </a>
  ) : (
    <Link {...look} href="/account">
      {icon}
      Account
    </Link>
  );
}
