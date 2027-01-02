import type { PhotoResponse } from "@upatayo/api-client";
import type { Problem } from "./problem";

interface SavedPhoto {
  key: string;
  state: "saved" | "removing";
  photo: PhotoResponse;
}

interface NewPhoto {
  key: string;
  state: "waiting" | "sending" | "failed";
  file: File;
  progress: number;
  reason?: string;
  canRetry?: boolean;
}

export type PhotoItem = SavedPhoto | NewPhoto;

interface Photos {
  items: PhotoItem[];
  problem: string | null;
}

export interface PhotoServer {
  send: (
    file: File,
    onProgress: (share: number) => void,
  ) => Promise<PhotoResponse>;
  order: (ids: string[]) => Promise<Problem | null>;
  remove: (id: string) => Promise<Problem | null>;
}

export type PhotoList = ReturnType<typeof createPhotoList>;

export class PhotoNotAdded extends Error {
  constructor(
    message: string,
    readonly canRetry: boolean,
  ) {
    super(message);
  }
}

export const MOST_PHOTOS = 20;
const MOST_BYTES = 15 * 1024 * 1024;
const MOST_AT_ONCE = 3;

export function createPhotoList(photos: PhotoResponse[], server: PhotoServer) {
  let content: Photos = { items: photos.map(saved), problem: null };
  let created = 0;
  let orderChanged = false;
  let savingOrder = false;
  const listeners = new Set<() => void>();

  function show(change: Partial<Photos>) {
    content = { ...content, ...change };
    for (const listener of listeners) listener();
  }

  function replace(key: string, change: (item: PhotoItem) => PhotoItem) {
    show({
      items: content.items.map((item) =>
        item.key === key ? change(item) : item,
      ),
    });
  }

  function update(key: string, change: Partial<NewPhoto>) {
    replace(key, (item) => ({ ...item, ...change }) as PhotoItem);
  }

  const countOf = (state: PhotoItem["state"]) =>
    content.items.filter((item) => item.state === state).length;

  function proceed() {
    if (savingOrder) return;
    for (const item of content.items) {
      if (countOf("sending") === MOST_AT_ONCE) return;
      if (item.state === "waiting") send(item);
    }
    if (orderChanged && countOf("sending") === 0) saveOrder();
  }

  async function send({ key, file }: NewPhoto) {
    update(key, { state: "sending", progress: 0 });
    try {
      const photo = await server.send(file, (progress) =>
        update(key, { progress }),
      );
      orderChanged = true;
      replace(key, () => ({ ...saved(photo), key }));
    } catch (error) {
      const isExpected = error instanceof PhotoNotAdded;
      update(key, {
        state: "failed",
        reason: isExpected ? error.message : "This photo could not be added.",
        canRetry: isExpected ? error.canRetry : true,
      });
    }
    proceed();
  }

  async function saveOrder() {
    savingOrder = true;
    orderChanged = false;
    const ids = content.items.flatMap((item) =>
      item.state === "saved" ? item.photo.id : [],
    );
    await succeeds(server.order(ids));
    savingOrder = false;
    proceed();
  }

  async function succeeds(change: Promise<Problem | null>) {
    const problem = await change.catch(() => noAnswer);
    if (problem) show({ problem: problem.message ?? noAnswer.message });
    return !problem;
  }

  return {
    current: () => content,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    add(files: File[]) {
      const room = MOST_PHOTOS - content.items.length;
      const tooMany = files.length - room;
      const added = files.slice(0, room).map((file): NewPhoto => {
        const photo = { key: `new-${created++}`, file, progress: 0 };
        return file.size > MOST_BYTES
          ? {
              ...photo,
              state: "failed",
              reason: "Use a photo of 15 MB or less.",
              canRetry: false,
            }
          : { ...photo, state: "waiting" };
      });
      show({
        items: [...content.items, ...added],
        problem:
          tooMany > 0
            ? `A home can have up to ${MOST_PHOTOS} photos. ${tooMany} were not added.`
            : null,
      });
      proceed();
    },

    report: (problem: string) => show({ problem }),

    retry(key: string) {
      show({ problem: null });
      update(key, { state: "waiting" });
      proceed();
    },

    move(key: string, place: number) {
      const item = content.items.find((item) => item.key === key);
      if (!item || content.items[place] === item) return;
      const items = content.items.filter((other) => other !== item);
      items.splice(place, 0, item);
      orderChanged = true;
      show({ items, problem: null });
      proceed();
    },

    async remove(key: string) {
      const item = content.items.find((item) => item.key === key);
      if (item && "photo" in item) {
        replace(key, () => ({ ...item, state: "removing" }));
        show({ problem: null });
        if (!(await succeeds(server.remove(item.photo.id)))) {
          replace(key, () => ({ ...item, state: "saved" }));
          return false;
        }
      }
      show({ items: content.items.filter((item) => item.key !== key) });
      return true;
    },
  };
}

const noAnswer = {
  message: "This could not be saved. Check your connection and try again.",
};

function saved(photo: PhotoResponse): SavedPhoto {
  return { key: photo.id, state: "saved", photo };
}
