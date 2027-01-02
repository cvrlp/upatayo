"use client";

import type { DocumentResponse } from "@upatayo/api-client";
import { PdfIcon, PictureIcon } from "@upatayo/web-ui";
import Image from "next/image";
import { useState } from "react";
import { dayLabel } from "@/lib/labels";

interface FileListProps {
  files: DocumentResponse[];
  address: string;
  empty: string;
}

const control =
  "inline-flex min-h-11 flex-none cursor-pointer items-center font-semibold underline";

export function FileList({ files, address, empty }: FileListProps) {
  if (files.length === 0) return <p>{empty}</p>;

  return (
    <>
      <p className="max-w-[62ch]">
        We keep a permanent record every time you open a file.
      </p>
      <ul className="border-t border-line">
        {files.map((file, place) => (
          <FileRow
            key={file.id}
            file={file}
            name={`file ${place + 1}`}
            address={`${address}/${file.id}`}
          />
        ))}
      </ul>
    </>
  );
}

interface FileRowProps {
  file: DocumentResponse;
  name: string;
  address: string;
}

function FileRow({ file, name, address }: FileRowProps) {
  const [view, setView] = useState<"unopened" | "shown" | "hidden">("unopened");
  const [isBroken, setBroken] = useState(false);
  const isPdf = file.type === "PDF";
  const isShown = view === "shown";

  return (
    <li className="border-b border-line py-3.5">
      <div className="flex min-h-13 items-center gap-4">
        <span className="grid size-12 flex-none place-items-center rounded-xl bg-soft">
          {isPdf ? <PdfIcon /> : <PictureIcon />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{isPdf ? "PDF" : "Photo"}</p>
          <p className="text-quiet">Added on {dayLabel(file.addedAt)}</p>
        </div>
        {isPdf ? (
          <a
            className={control}
            href={address}
            aria-label={`Download ${name}`}
            download
          >
            Download
          </a>
        ) : (
          <button
            type="button"
            className={control}
            aria-label={`${isShown ? "Hide" : "Show"} ${name}`}
            onClick={() => setView(isShown ? "hidden" : "shown")}
          >
            {isShown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {view !== "unopened" && (
        <div className="mt-3.5" hidden={!isShown}>
          {isBroken ? (
            <p role="alert" className="text-alert">
              We could not open this file. Reload the page and try again.
            </p>
          ) : (
            <Image
              className="h-auto max-h-[80vh] w-auto max-w-full rounded-2xl bg-soft"
              src={address}
              alt={`What ${name} shows`}
              width={1600}
              height={1200}
              unoptimized
              onError={() => setBroken(true)}
            />
          )}
        </div>
      )}
    </li>
  );
}
