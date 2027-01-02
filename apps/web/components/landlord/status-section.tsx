import type { ReactNode, Ref } from "react";

interface StatusSectionProps {
  ref: Ref<HTMLElement>;
  label: ReactNode;
  text: string;
  note?: { title: string; text: string };
  children?: ReactNode;
}

export function StatusSection({
  ref,
  label,
  text,
  note,
  children,
}: StatusSectionProps) {
  return (
    <section
      ref={ref}
      aria-label="Status"
      tabIndex={-1}
      className="mt-4 mb-9 grid justify-items-start gap-4 outline-none"
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        {label}
        <p>{text}</p>
      </div>
      {note && (
        <div className="max-w-160 rounded-2xl bg-alert-soft px-5 py-4">
          <p className="font-semibold">{note.title}</p>
          <p className="mt-1 wrap-anywhere whitespace-pre-line">{note.text}</p>
        </div>
      )}
      {children}
    </section>
  );
}
