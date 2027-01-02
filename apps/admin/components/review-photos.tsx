import type { PhotoResponse } from "@upatayo/api-client";
import { Label } from "@upatayo/web-ui";
import Image from "next/image";

interface ReviewPhotosProps {
  photos: PhotoResponse[];
  added: Set<string>;
}

const ROW_HEIGHT = 14;

export function ReviewPhotos({ photos, added }: ReviewPhotosProps) {
  if (photos.length === 0) return <p>This home has no photos.</p>;

  return (
    <ul className="flex flex-wrap gap-2.5 after:grow-999">
      {photos.map(({ id, large, width, height }, index) => {
        const shape = width / height;
        return (
          <li
            key={id}
            className="relative"
            style={{ flex: `${shape} 1 ${shape * ROW_HEIGHT}rem` }}
          >
            <a href={large} target="_blank" rel="noreferrer">
              <Image
                src={large}
                width={width}
                height={height}
                alt={`${index + 1} of ${photos.length}, opens in a new tab`}
                className="h-auto w-full rounded-2xl bg-soft"
                sizes="(min-width: 48rem) 30rem, 100vw"
              />
            </a>
            {added.has(id) && (
              <span className="absolute top-3 left-3">
                <Label isGood>New</Label>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
