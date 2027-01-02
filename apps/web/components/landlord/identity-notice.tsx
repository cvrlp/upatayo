import type { VerificationResponse } from "@upatayo/api-client";
import Link from "next/link";
import { IdIcon } from "../icons";

const notices = {
  NOT_SENT: {
    text: "We need your ID before you can send a home for approval.",
    link: "Send your ID",
  },
  WAITING: { text: "We are checking your ID.", link: "See your ID" },
  VERIFIED: { text: "We approved your ID.", link: "See your ID" },
  RETURNED: { text: "We sent your ID back to you.", link: "See why" },
};

export function IdentityNotice({
  status,
}: Pick<VerificationResponse, "status">) {
  const { text, link } = notices[status];

  return (
    <p className="mt-7 flex flex-wrap items-center gap-x-2.5">
      <IdIcon />
      {text}
      <Link
        className="inline-flex min-h-11 items-center font-semibold underline"
        href="/landlord/verification"
      >
        {link}
      </Link>
    </p>
  );
}
