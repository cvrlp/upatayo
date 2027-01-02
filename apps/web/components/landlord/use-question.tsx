import { AlertDialog } from "@base-ui/react/alert-dialog";
import { alertButton, mainButton, quietButton } from "@upatayo/web-ui";
import { useRef, useState } from "react";

interface Question {
  title: string;
  text: string;
  yes: string;
  no: string;
  isFinal?: boolean;
}

export function useQuestion({ title, text, yes, no, isFinal }: Question) {
  const [asked, setAsked] = useState<{ answer: (yes: boolean) => void }>();
  const safeAnswer = useRef<HTMLButtonElement>(null);
  const ask = () =>
    new Promise<boolean>((resolve) => setAsked({ answer: resolve }));

  function close(isYes: boolean) {
    asked?.answer(isYes);
    setAsked(undefined);
  }

  const dialog = (
    <AlertDialog.Root
      open={asked !== undefined}
      onOpenChange={(open) => !open && close(false)}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-20 bg-black/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <AlertDialog.Popup
          initialFocus={safeAnswer}
          className="fixed inset-x-4 bottom-4 z-20 mx-auto max-w-115 rounded-[1.75rem] bg-white p-7 transition duration-200 outline-none data-ending-style:translate-y-3 data-ending-style:opacity-0 data-starting-style:translate-y-3 data-starting-style:opacity-0 motion-reduce:transition-none sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 sm:data-ending-style:-translate-y-[45%] sm:data-starting-style:-translate-y-[45%]"
        >
          <AlertDialog.Title className="font-display text-2xl font-bold tracking-[-0.03em]">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2.5 text-lg/normal">
            {text}
          </AlertDialog.Description>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              className={isFinal ? alertButton : mainButton}
              onClick={() => close(true)}
            >
              {yes}
            </button>
            <AlertDialog.Close ref={safeAnswer} className={quietButton}>
              {no}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );

  return { ask, dialog };
}
