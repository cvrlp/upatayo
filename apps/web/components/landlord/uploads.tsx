import { useRef, useState, useSyncExternalStore } from "react";
import type { UploadList } from "@/lib/upload-list";
import { PlusIcon } from "../icons";
import { useLeaveWarning } from "./use-leave-warning";

export function useUploads<Saved extends { id: string }>(
  list: UploadList<Saved>,
) {
  const { items, problem } = useSyncExternalStore(
    list.subscribe,
    list.current,
    list.current,
  );
  const area = useRef<HTMLDivElement>(null);
  const [news, setNews] = useState("");
  useLeaveWarning(() => items.some((item) => "file" in item));

  async function remove(key: string, place: number) {
    if (!(await list.remove(key))) return;
    setNews(`The ${list.name} is deleted.`);
    const next = area.current?.querySelector<HTMLElement>(
      `li:nth-child(${place + 1}) button`,
    );
    (next ?? area.current?.querySelector("input"))?.focus();
  }

  return { area, items, problem, news, setNews, remove };
}

interface AddFilesProps {
  id: string;
  label: string;
  accept: string;
  isInvalid: boolean;
  className: string;
  onAdd: (files: File[]) => void;
}

export function AddFiles({
  id,
  label,
  accept,
  isInvalid,
  className,
  onAdd,
}: AddFilesProps) {
  return (
    <div
      className={`relative grid place-content-center justify-items-center gap-1.5 bg-soft hover:bg-soft-dark has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${isInvalid ? "ring-2 ring-alert" : ""} ${className}`}
    >
      <PlusIcon />
      <label className="font-semibold" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="absolute inset-0 cursor-pointer opacity-0 file:cursor-pointer"
        type="file"
        accept={accept}
        multiple
        aria-describedby={problemId(id)}
        onChange={({ currentTarget }) => {
          onAdd([...(currentTarget.files ?? [])]);
          currentTarget.value = "";
        }}
      />
    </div>
  );
}

interface UploadNewsProps {
  id: string;
  news: string;
  problem: string | null;
}

export function UploadNews({ id, news, problem }: UploadNewsProps) {
  return (
    <>
      <p role="status" className="sr-only">
        {news}
      </p>
      <p id={problemId(id)} role="alert" className="text-alert empty:hidden">
        {problem}
      </p>
    </>
  );
}

const problemId = (id: string) => `${id}-problem`;
