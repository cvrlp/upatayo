import { quietButton } from "@upatayo/web-ui";
import Link from "next/link";

interface MoreWaitingProps {
  path: string;
  things: string;
  isFirstPage: boolean;
  next?: string | null;
}

export function MoreWaiting({
  path,
  things,
  isFirstPage,
  next,
}: MoreWaitingProps) {
  return (
    <nav className="mt-9 flex gap-3" aria-label={`More waiting ${things}`}>
      {!isFirstPage && (
        <Link className={quietButton} href={path}>
          Oldest {things}
        </Link>
      )}
      {next && (
        <Link className={quietButton} href={`${path}?after=${next}`}>
          Newer {things}
        </Link>
      )}
    </nav>
  );
}
