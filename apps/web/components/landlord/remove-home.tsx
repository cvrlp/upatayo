import { quietButton } from "@upatayo/web-ui";
import { startTransition, useActionState } from "react";
import { removeHome } from "@/app/landlord/actions";
import { useQuestion } from "./use-question";

export function RemoveHome({ id }: { id: string }) {
  const { ask, dialog } = useQuestion({
    title: "Remove this home?",
    text: "Renters can no longer find it, and its photos are deleted. You cannot undo this.",
    yes: "Remove",
    no: "Keep it",
    isFinal: true,
  });
  const [problem, remove, removing] = useActionState(
    () => removeHome(id),
    null,
  );

  return (
    <div className="border-t border-line py-9">
      <button
        type="button"
        className={`${quietButton} disabled:opacity-60`}
        disabled={removing}
        onClick={async () => {
          if (await ask()) startTransition(remove);
        }}
      >
        Remove this home
      </button>
      <p role="alert" className="mt-3 text-alert empty:hidden">
        {problem?.message}
      </p>
      {dialog}
    </div>
  );
}
