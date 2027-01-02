import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Alert } from "./alert";
import logo from "./logo.svg";

interface SiteHeaderProps {
  search?: ReactNode;
  hiddenOnPhones?: boolean;
  children?: ReactNode;
}

export function SiteHeader({
  search,
  hiddenOnPhones,
  children,
}: SiteHeaderProps) {
  const position = search ? "-top-12 md:top-0" : "top-0";

  return (
    <>
      <header
        className={`sticky z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-x-5 gap-y-3 bg-white px-edge py-3.5 ${position} ${hiddenOnPhones ? "max-md:hidden" : ""}`}
      >
        <Link
          className="inline-flex items-center gap-2 justify-self-start font-display text-2xl leading-none font-extrabold tracking-[-0.045em]"
          href="/"
        >
          <Image src={logo} alt="" loading="eager" />
          upatayo
        </Link>
        {search && (
          <div className="max-md:col-span-full max-md:row-start-2">
            {search}
          </div>
        )}
        <div className="col-start-3 justify-self-end">{children}</div>
      </header>
      <noscript>
        <div className="px-edge pt-page">
          <Alert>Please turn on JavaScript to use upatayo.</Alert>
        </div>
      </noscript>
    </>
  );
}
