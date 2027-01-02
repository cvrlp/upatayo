import type { Problem } from "@upatayo/api-client";
import { type RefObject, useEffect } from "react";

export function useFocusOnMistake(
  form: RefObject<HTMLFormElement | null>,
  problem: Problem | null,
) {
  useEffect(() => {
    if (!problem?.errors) return;
    const frame = requestAnimationFrame(() => {
      const first = form.current?.querySelector("[data-invalid]");
      if (!first || first.contains(document.activeElement)) return;
      const control =
        first.querySelector<HTMLElement>("input[type=file]") ??
        first.querySelector<HTMLElement>("button, input, [tabindex='0']");
      control?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [form, problem]);
}
