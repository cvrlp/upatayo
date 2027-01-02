import { Accessibility } from "@dnd-kit/dom";
import {
  DragDropProvider,
  type DragEndEvent,
  PointerSensor,
} from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import { MOST_PHOTOS, type PhotoItem, type PhotoList } from "@/lib/photo-list";
import { PlusIcon } from "../icons";
import { PhotoTile, tile } from "./photo-tile";
import { useLeaveWarning } from "./use-leave-warning";

interface PhotoEditorProps {
  list: PhotoList;
  locked: boolean;
  mayChange: () => Promise<boolean>;
}

export function PhotoEditor({ list, locked, mayChange }: PhotoEditorProps) {
  const { items, problem } = useSyncExternalStore(
    list.subscribe,
    list.current,
    list.current,
  );
  const grid = useRef<HTMLDivElement>(null);
  const [news, setNews] = useState("");
  const [undoneDrags, setUndoneDrags] = useState(0);
  const id = useId();
  useLeaveWarning(() => items.some((item) => "file" in item));

  async function add(files: File[]) {
    if (files.length > 0 && (await mayChange())) list.add(files);
  }

  async function move(key: string, place: number) {
    if (!(await mayChange())) return false;
    list.move(key, place);
    setNews(`This is photo ${place + 1} of ${items.length} now.`);
    return true;
  }

  async function remove(item: PhotoItem, place: number) {
    if (item.state === "saved" && !(await mayChange())) return;
    if (!(await list.remove(item.key))) return;
    setNews("The photo is deleted.");
    const controls = grid.current?.querySelectorAll<HTMLElement>("li button");
    (controls?.[place] ?? grid.current?.querySelector("input"))?.focus();
  }

  async function drop({ canceled, operation: { source } }: DragEndEvent) {
    if (canceled || !isSortable(source)) return;
    if (source.index === source.initialIndex) return;
    const isMoved = await move(String(source.id), source.index);
    if (!isMoved) setUndoneDrags((count) => count + 1);
  }

  return (
    <div className="grid gap-3" data-invalid={problem ? "" : undefined}>
      <div ref={grid} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                onRemove={() => remove(item, place)}
              />
            ))}
          </ul>
        </DragDropProvider>
        {!locked && items.length < MOST_PHOTOS && (
          <div
            className={`relative grid place-content-center justify-items-center gap-1.5 bg-soft hover:bg-soft-dark has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${problem ? "ring-2 ring-alert" : ""} ${items.length > 0 ? tile : "col-span-full h-56 rounded-2xl"}`}
          >
            <PlusIcon />
            <label className="font-semibold" htmlFor={id}>
              Add photos
            </label>
            <input
              id={id}
              className="absolute inset-0 cursor-pointer opacity-0 file:cursor-pointer"
              type="file"
              accept="image/jpeg,image/png"
              multiple
              aria-describedby={`${id}-problem`}
              onChange={({ currentTarget }) => {
                add([...(currentTarget.files ?? [])]);
                currentTarget.value = "";
              }}
            />
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {news}
      </p>
      <p id={`${id}-problem`} role="alert" className="text-alert empty:hidden">
        {problem}
      </p>
    </div>
  );
}
