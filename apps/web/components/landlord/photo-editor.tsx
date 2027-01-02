import { Accessibility } from "@dnd-kit/dom";
import {
  DragDropProvider,
  type DragEndEvent,
  PointerSensor,
} from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import type { PhotoResponse } from "@upatayo/api-client";
import { useId, useState } from "react";
import type { UploadItem, UploadList } from "@/lib/upload-list";
import { PhotoTile, tile } from "./photo-tile";
import { AddFiles, UploadNews, useUploads } from "./uploads";

interface PhotoEditorProps {
  list: UploadList<PhotoResponse>;
  locked: boolean;
  mayChange: () => Promise<boolean>;
}

export function PhotoEditor({ list, locked, mayChange }: PhotoEditorProps) {
  const { area, items, problem, news, setNews, remove } = useUploads(list);
  const [undoneDrags, setUndoneDrags] = useState(0);
  const id = useId();

  async function add(files: File[]) {
    if (files.length > 0 && (await mayChange())) list.add(files);
  }

  async function move(key: string, place: number) {
    if (!(await mayChange())) return false;
    list.move(key, place);
    setNews(`This is photo ${place + 1} of ${items.length} now.`);
    return true;
  }

  async function askAndRemove(item: UploadItem<PhotoResponse>, place: number) {
    if (item.state === "saved" && !(await mayChange())) return;
    await remove(item.key, place);
  }

  async function drop({ canceled, operation: { source } }: DragEndEvent) {
    if (canceled || !isSortable(source)) return;
    if (source.index === source.initialIndex) return;
    const isMoved = await move(String(source.id), source.index);
    if (!isMoved) setUndoneDrags((count) => count + 1);
  }

  return (
    <div className="grid gap-3" data-invalid={problem ? "" : undefined}>
      <div ref={area} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <DragDropProvider
          key={undoneDrags}
          sensors={[PointerSensor]}
          plugins={(plugins) =>
            plugins.filter((plugin) => plugin !== Accessibility)
          }
          onDragEnd={drop}
        >
          <ul className="contents">
            {items.map((item, place) => (
              <PhotoTile
                key={item.key}
                item={item}
                place={place}
                count={items.length}
                locked={locked}
                onMove={(place) => move(item.key, place)}
                onRetry={() => list.retry(item.key)}
                onRemove={() => askAndRemove(item, place)}
              />
            ))}
          </ul>
        </DragDropProvider>
        {!locked && items.length < list.most && (
          <AddFiles
            id={id}
            label="Add photos"
            accept="image/jpeg,image/png"
            isInvalid={problem !== null}
            className={
              items.length > 0 ? tile : "col-span-full h-56 rounded-2xl"
            }
            onAdd={add}
          />
        )}
      </div>
      <UploadNews id={id} news={news} problem={problem} />
    </div>
  );
}
