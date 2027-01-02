import { type ReactNode, useId } from "react";

interface SectionProps {
  title: string;
  help: string;
  children: ReactNode;
}

export function Section({ title, help, children }: SectionProps) {
  const id = useId();

  return (
    <section
      className="grid grid-cols-1 gap-x-14 gap-y-7 border-t border-line py-9 md:py-12 lg:grid-cols-[17rem_minmax(0,1fr)]"
      aria-labelledby={id}
    >
      <div>
        <h2
          className="font-display text-2xl font-bold tracking-[-0.03em]"
          id={id}
        >
          {title}
        </h2>
        <p className="mt-2 max-w-[44ch] text-quiet">{help}</p>
      </div>
      <div className="grid max-w-160 grid-cols-1 gap-7">{children}</div>
    </section>
  );
}
