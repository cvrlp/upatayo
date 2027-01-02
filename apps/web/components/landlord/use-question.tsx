import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  alertButton,
  dialogBackdrop,
  dialogPopup,
  dialogTitle,
  mainButton,
  quietButton,
} from "@upatayo/web-ui";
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
        <AlertDialog.Backdrop className={dialogBackdrop} />
        <AlertDialog.Popup initialFocus={safeAnswer} className={dialogPopup}>
          <AlertDialog.Title className={dialogTitle}>{title}</AlertDialog.Title>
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
