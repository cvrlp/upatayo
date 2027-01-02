import { BackLink } from "@upatayo/web-ui";
import { type ReactNode, useId } from "react";

interface ReviewPageProps {
  back: { href: string; label: string };
  title: string;
  decision: ReactNode;
  children: ReactNode;
}

export function ReviewPage({
  back,
  title,
  decision,
  children,
}: ReviewPageProps) {
  return (
    <article className="max-w-330">
      <BackLink href={back.href}>{back.label}</BackLink>
      <h1 className="mt-3 max-w-[24ch] font-display text-[clamp(1.875rem,4.4vw,3.25rem)]/[1.08] font-bold tracking-[-0.04em] text-balance wrap-anywhere [word-spacing:0.08em]">
        {title}
      </h1>
      <div className="mt-9 grid grid-cols-1 gap-x-[clamp(2.25rem,5vw,5rem)] gap-y-11 lg:grid-cols-[minmax(0,1fr)_24.5rem]">
        <div className="lg:col-start-2 lg:row-start-1">{decision}</div>
        <div className="grid grid-cols-1 content-start gap-13 lg:row-start-1">
          {children}
        </div>
      </div>
    </article>
  );
}

interface PartProps {
  title: string;
  change?: string;
  children: ReactNode;
}

export function Part({ title, change, children }: PartProps) {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <h2
        className="font-display text-[1.5625rem]/[1.2] font-bold tracking-[-0.025em]"
        id={id}
      >
        {title}
      </h2>
      {change && <p className="mt-2 font-semibold text-accent">{change}</p>}
      <div className="mt-5 grid grid-cols-1 gap-6">{children}</div>
    </section>
  );
}

interface NoteProps {
  title: string;
  children: ReactNode;
}

export function Note({ title, children }: NoteProps) {
  return (
    <div className="rounded-2xl bg-alert-soft px-5 py-4">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 wrap-anywhere whitespace-pre-line">{children}</p>
    </div>
  );
}
