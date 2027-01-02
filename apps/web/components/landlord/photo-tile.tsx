import { Menu } from "@base-ui/react/menu";
import { useSortable } from "@dnd-kit/react/sortable";
import type { PhotoResponse } from "@upatayo/api-client";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import type { UploadItem } from "@/lib/upload-list";
import { MoreIcon } from "../icons";
import { option, panel } from "../panel";
import { UploadProgress } from "./upload-progress";

export const tile = "aspect-square rounded-2xl sm:aspect-4/3";

interface PhotoTileProps {
  item: UploadItem<PhotoResponse>;
  place: number;
  count: number;
  locked: boolean;
  onMove: (place: number) => void;
  onRetry: () => void;
  onRemove: () => void;
}

export function PhotoTile({
  item,
  place,
  count,
  locked,
  onMove,
  onRetry,
  onRemove,
}: PhotoTileProps) {
  const isSaved = item.state === "saved";
  const { ref, isDragSource } = useSortable({
    id: item.key,
    index: place,
    disabled: locked || !isSaved,
  });
  const name = `Photo ${place + 1}`;

  return (
    <li
      ref={ref}
      className={`relative overflow-hidden bg-soft select-none [-webkit-touch-callout:none] ${tile} ${locked || !isSaved ? "" : "cursor-grab"} ${isDragSource ? "shadow-[0_12px_32px_rgb(0_0_0/0.3)]" : ""}`}
    >
      {"saved" in item ? (
        <Image
          className={`size-full object-cover transition-opacity ${isSaved ? "" : "opacity-40"}`}
          src={item.saved.small}
          alt={name}
          width={item.saved.width}
          height={item.saved.height}
          sizes="(min-width: 40rem) 13rem, 45vw"
          draggable={false}
        />
      ) : (
        item.state !== "failed" && <Preview file={item.file} alt={name} />
      )}
      {place === 0 && isSaved && (
        <span className="absolute bottom-2 left-2 rounded-full bg-white px-3 py-1 text-sm/[1.4] font-semibold">
          First photo
        </span>
      )}
      {(item.state === "waiting" || item.state === "sending") && (
        <UploadProgress
          name={name.toLowerCase()}
          progress={item.progress}
          className="absolute inset-x-3 bottom-3"
          trackClassName="bg-white"
        />
      )}
      {item.state === "failed" && (
        <div className="flex size-full flex-col justify-between bg-alert-soft p-3">
          <p className="text-sm/[1.35] text-alert">{item.reason}</p>
          <div className="flex gap-3.5 text-sm font-semibold underline">
            {item.canRetry && (
              <TileButton onClick={onRetry}>Try again</TileButton>
            )}
            <TileButton onClick={onRemove}>Remove</TileButton>
          </div>
        </div>
      )}
      {isSaved && !locked && (
        <Menu.Root>
          <Menu.Trigger
            className="group absolute top-0.5 right-0.5 grid size-11 cursor-pointer place-items-center rounded-full"
            aria-label={`Change photo ${place + 1}`}
          >
            <span className="grid size-8 place-items-center rounded-full bg-white group-hover:bg-soft-dark">
              <MoreIcon />
            </span>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner className="z-20" sideOffset={6} align="end">
              <Menu.Popup className={`${panel} w-64!`}>
                {place > 0 && (
                  <>
                    <Menu.Item className={option} onClick={() => onMove(0)}>
                      Make this the first photo
                    </Menu.Item>
                    <Menu.Item
                      className={option}
                      onClick={() => onMove(place - 1)}
                    >
                      Move earlier
                    </Menu.Item>
                  </>
                )}
                {place < count - 1 && (
                  <Menu.Item
                    className={option}
                    onClick={() => onMove(place + 1)}
                  >
                    Move later
                  </Menu.Item>
                )}
                <Menu.Item className={option} onClick={onRemove}>
                  Delete
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </li>
  );
}

function TileButton(button: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="min-h-11 cursor-pointer" {...button} />
  );
}

function Preview({ file, alt }: { file: File; alt: string }) {
  const [address, setAddress] = useState<string>();

  useEffect(() => {
    const address = URL.createObjectURL(file);
    setAddress(address);
    return () => URL.revokeObjectURL(address);
  }, [file]);

  return (
    address && (
      <img
        className="size-full object-cover opacity-50"
        src={address}
        alt={alt}
        decoding="async"
      />
    )
  );
}
