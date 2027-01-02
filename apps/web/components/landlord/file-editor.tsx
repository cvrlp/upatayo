import type { DocumentResponse } from "@upatayo/api-client";
import { useId } from "react";
import type { UploadList } from "@/lib/upload-list";
import { FileRow } from "./file-row";
import { AddFiles, UploadNews, useUploads } from "./uploads";

interface FileEditorProps {
  list: UploadList<DocumentResponse>;
  locked: boolean;
}

export function FileEditor({ list, locked }: FileEditorProps) {
  const { area, items, problem, news, remove } = useUploads(list);
  const id = useId();

  return (
    <div
      className="grid grid-cols-1 gap-4"
      data-invalid={problem ? "" : undefined}
    >
      <div ref={area} className="grid grid-cols-1 gap-4">
        {items.length > 0 && (
          <ul className="border-t border-line">
            {items.map((item, place) => (
              <FileRow
                key={item.key}
                item={item}
                place={place}
                locked={locked}
                onRetry={() => list.retry(item.key)}
                onRemove={() => remove(item.key, place)}
              />
            ))}
          </ul>
        )}
        {!locked && items.length < list.most && (
          <AddFiles
            id={id}
            label="Add files"
            accept="image/jpeg,image/png,application/pdf"
            isInvalid={problem !== null}
            className="h-36 rounded-2xl"
            onAdd={(files) => files.length > 0 && list.add(files)}
          />
        )}
      </div>
      <UploadNews id={id} news={news} problem={problem} />
      <p className="text-pretty text-quiet">
        Only our review team can open your files. We delete them 90 days after
        our decision.
      </p>
    </div>
  );
}
