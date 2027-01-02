"use client";

import { mainButton } from "@upatayo/web-ui";
import { useActionState } from "react";
import { addHome } from "@/app/landlord/actions";

export function AddHome({ accountId }: { accountId: string }) {
  const [problem, add, adding] = useActionState(() => addHome(accountId), null);

  return (
    <form action={add}>
      <button
        type="submit"
        className={`${mainButton} disabled:opacity-60`}
        disabled={adding}
      >
        Add a home
      </button>
      <p role="alert" className="mt-3 text-alert empty:hidden">
        {problem?.message}
      </p>
    </form>
  );
}
