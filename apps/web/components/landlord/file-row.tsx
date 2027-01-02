import type { DocumentResponse } from "@upatayo/api-client";
import { PdfIcon, PictureIcon } from "@upatayo/web-ui";
import type { ReactNode } from "react";
import type { UploadItem } from "@/lib/upload-list";
import { UploadProgress } from "./upload-progress";

const day = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "long",
  timeZone: "Asia/Manila",
});
const typeNames = { PHOTO: "Photo", PDF: "PDF" };

interface FileRowProps {
  item: UploadItem<DocumentResponse>;
  place: number;
  locked: boolean;
  onRetry: () => void;
  onRemove: () => void;
}

export function FileRow({
  item,
  place,
  locked,
  onRetry,
  onRemove,
}: FileRowProps) {
  const isPdf =
    "saved" in item
      ? item.saved.type === "PDF"
      : item.file.type === "application/pdf";
  const name =
    "saved" in item
      ? (item.name ?? typeNames[item.saved.type])
      : item.file.name;

  return (
    <li
      className={`flex min-h-20 items-center gap-4 border-b border-line py-3.5 ${item.state === "removing" ? "opacity-40" : ""}`}
    >
      <span className="grid size-12 flex-none place-items-center rounded-xl bg-soft">
        {isPdf ? <PdfIcon /> : <PictureIcon />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{name}</p>
        {"saved" in item ? (
          <p className="text-quiet">
            Added on {day.format(new Date(item.saved.addedAt))}
          </p>
        ) : item.state === "failed" ? (
          <>
            <p className="text-alert">{item.reason}</p>
            <div className="flex gap-4">
              {item.canRetry && (
                <RowButton onClick={onRetry}>Try again</RowButton>
              )}
              <RowButton onClick={onRemove}>Remove</RowButton>
            </div>
          </>
        ) : (
          <UploadProgress
            name={name}
            progress={item.progress}
            className="mt-2.5 max-w-60"
            trackClassName="bg-soft-dark"
          />
        )}
      </div>
      {item.state === "saved" && !locked && (
        <RowButton label={`Delete file ${place + 1}`} onClick={onRemove}>
          Delete
        </RowButton>
      )}
    </li>
  );
}

interface RowButtonProps {
  label?: string;
  onClick: () => void;
  children: ReactNode;
}

function RowButton({ label, ...button }: RowButtonProps) {
  return (
    <button
      type="button"
      className="min-h-11 flex-none cursor-pointer font-semibold underline"
      aria-label={label}
      {...button}
    />
  );
}
