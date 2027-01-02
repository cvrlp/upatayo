"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { PhotoResponse } from "@upatayo/api-client";
import { quietButton } from "@upatayo/web-ui";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { photoMosaic } from "./shapes";

interface PhotoGalleryProps {
  title: string;
  photos: PhotoResponse[];
}

export function PhotoGallery({ title, photos }: PhotoGalleryProps) {
  const router = useRouter();
  const openedHere = useRef(false);
  const chosen = Number(useSearchParams().get("photo"));
  const isOpen = chosen >= 1 && chosen <= photos.length;
  const tiles = photos.length >= 5 ? 5 : Math.min(photos.length, 3);
  const nameOf = (index: number) =>
    `${title}, ${index + 1} of ${photos.length}`;

  function open(number: number) {
    openedHere.current = true;
    window.history.pushState(null, "", `?photo=${number}`);
  }

  function close() {
    if (openedHere.current) router.back();
    else window.history.replaceState(null, "", window.location.pathname);
    openedHere.current = false;
  }

  return (
    <div className="relative max-md:-mx-edge">
      <div className={`${photoMosaic} ${columnsFor(tiles)}`}>
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            className={`w-full flex-none cursor-pointer snap-center snap-always bg-soft -outline-offset-3 ${index >= tiles ? "md:hidden" : ""} ${index === 0 && tiles >= 3 ? "md:row-span-2" : ""}`}
            onClick={() => open(index + 1)}
          >
            <Image
              src={photo.large}
              width={photo.width}
              height={photo.height}
              alt={nameOf(index)}
              className="size-full object-cover"
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              sizes={`(min-width: 48rem) ${widthOf(index, tiles)}, 100vw`}
            />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <button
          type="button"
          className="absolute right-4 bottom-4 min-h-11 cursor-pointer rounded-full bg-white px-5 font-semibold shadow-[0_2px_8px_rgb(0_0_0/0.18)] hover:bg-soft"
          onClick={() => open(1)}
        >
          Show all {photos.length} photos
        </button>
      )}
      <Dialog.Root open={isOpen} onOpenChange={(open) => open || close()}>
        <Dialog.Portal>
          <Dialog.Popup className="fixed inset-0 z-30 overflow-y-auto bg-white transition-opacity duration-200 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
            <div className="sticky top-0 flex items-center justify-between gap-4 bg-white px-edge py-3.5">
              <Dialog.Title className="truncate font-semibold">
                {title}
              </Dialog.Title>
              <Dialog.Close className={quietButton}>Close</Dialog.Close>
            </div>
            <div className="mx-auto grid max-w-240 gap-2.5 pb-page md:px-edge">
              {photos.map((photo, index) => (
                <Image
                  key={photo.id}
                  ref={index + 1 === chosen ? showFirst : undefined}
                  src={photo.large}
                  width={photo.width}
                  height={photo.height}
                  alt={nameOf(index)}
                  className="h-auto w-full scroll-mt-20 bg-soft md:rounded-[1.375rem]"
                  sizes="(min-width: 60rem) 60rem, 100vw"
                />
              ))}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function showFirst(photo: HTMLImageElement | null) {
  photo?.scrollIntoView();
}

function widthOf(index: number, tiles: number) {
  if (tiles === 1) return "100vw";
  return index === 0 || tiles === 2 ? "60rem" : "30rem";
}

function columnsFor(tiles: number) {
  if (tiles >= 5) return "md:grid-cols-[2fr_1fr_1fr] md:grid-rows-2";
  if (tiles === 3) return "md:grid-cols-[2fr_1fr] md:grid-rows-2";
  return tiles === 2 ? "md:grid-cols-2" : "";
}
