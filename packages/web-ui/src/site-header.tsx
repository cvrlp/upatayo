import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import logo from "./logo.svg";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-edge py-4">
      <Link
        className="inline-flex items-center gap-2 font-display text-2xl leading-none font-extrabold tracking-[-0.045em]"
        href="/"
      >
        <Image src={logo} alt="" loading="eager" />
        upatayo
      </Link>
      {children}
    </header>
  );
}
