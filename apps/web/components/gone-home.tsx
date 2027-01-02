"use client";

import { quietButton } from "@upatayo/web-ui";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { changeSaved } from "./saved-store";
import { photoFrame } from "./shapes";

export function GoneHome({ id }: { id: string }) {
  const router = useRouter();
  const [removing, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      if (await changeSaved(id, false)) startTransition(() => router.refresh());
    });
  }

  return (
    <article
      className={`grid content-center justify-items-center gap-5 p-6 text-center ${photoFrame}`}
    >
      <p className="text-lg/normal text-balance text-quiet">
        This home is no longer available.
      </p>
      <button
        type="button"
        className={`bg-white ${quietButton}`}
        disabled={removing}
        onClick={remove}
      >
        {removing ? "Removing" : "Remove"}
      </button>
    </article>
  );
}
