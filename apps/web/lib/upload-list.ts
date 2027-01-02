import type { Problem } from "@upatayo/api-client";
import { noAnswer } from "./no-answer";

interface SavedItem<Saved> {
  key: string;
  state: "saved" | "removing";
  saved: Saved;
  name?: string;
}

interface NewItem {
  key: string;
  state: "waiting" | "sending" | "failed";
  file: File;
  progress: number;
  reason?: string;
  canRetry?: boolean;
}

export type UploadItem<Saved> = SavedItem<Saved> | NewItem;

interface Uploads<Saved> {
  items: UploadItem<Saved>[];
  problem: string | null;
}

export interface UploadServer<Saved> {
  send: (file: File, onProgress: (share: number) => void) => Promise<Saved>;
  remove: (id: string) => Promise<Problem | null>;
  order?: (ids: string[]) => Promise<Problem | null>;
}

interface UploadKind {
  name: "photo" | "file";
  most: number;
}

export type UploadList<Saved extends { id: string }> = ReturnType<
  typeof createUploadList<Saved>
>;

export class NotAdded extends Error {
  constructor(
    message: string,
    readonly canRetry: boolean,
  ) {
    super(message);
  }
}

const MOST_BYTES = 15 * 1024 * 1024;
const MOST_AT_ONCE = 3;

export function createUploadList<Saved extends { id: string }>(
  found: Saved[],
  server: UploadServer<Saved>,
  { name, most }: UploadKind,
) {
  type Item = UploadItem<Saved>;
  const savedItem = (saved: Saved): SavedItem<Saved> => ({
    key: saved.id,
    state: "saved",
    saved,
  });

  let content: Uploads<Saved> = { items: found.map(savedItem), problem: null };
  let created = 0;
  let orderChanged = false;
  let savingOrder = false;
  const listeners = new Set<() => void>();

  function show(change: Partial<Uploads<Saved>>) {
    content = { ...content, ...change };
    for (const listener of listeners) listener();
  }

  function replace(key: string, change: (item: Item) => Item) {
    show({
      items: content.items.map((item) =>
        item.key === key ? change(item) : item,
      ),
    });
  }

  function update(key: string, change: Partial<NewItem>) {
    replace(key, (item) => ({ ...item, ...change }) as Item);
  }

  const countOf = (state: Item["state"]) =>
    content.items.filter((item) => item.state === state).length;

  function proceed() {
    if (savingOrder) return;
    for (const item of content.items) {
      if (countOf("sending") === MOST_AT_ONCE) return;
      if (item.state === "waiting") send(item);
    }
    if (orderChanged && countOf("sending") === 0) saveOrder();
  }

  async function send({ key, file }: NewItem) {
    update(key, { state: "sending", progress: 0 });
    try {
      const saved = await server.send(file, (progress) =>
        update(key, { progress }),
      );
      orderChanged = true;
      replace(key, () => ({ ...savedItem(saved), key, name: file.name }));
    } catch (error) {
      const isExpected = error instanceof NotAdded;
      update(key, {
        state: "failed",
        reason: isExpected ? error.message : `This ${name} could not be added.`,
        canRetry: isExpected ? error.canRetry : true,
      });
    }
    proceed();
  }

  async function saveOrder() {
    orderChanged = false;
    if (!server.order) return;
    savingOrder = true;
    const ids = content.items.flatMap((item) =>
      item.state === "saved" ? item.saved.id : [],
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
    name,
    most,

    current: () => content,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    add(files: File[]) {
      const room = most - content.items.length;
      const tooMany = files.length - room;
      const added = files.slice(0, room).map((file): NewItem => {
        const item = { key: `new-${created++}`, file, progress: 0 };
        return file.size > MOST_BYTES
          ? {
              ...item,
              state: "failed",
              reason: `Use a ${name} of 15 MB or less.`,
              canRetry: false,
            }
          : { ...item, state: "waiting" };
      });
      show({
        items: [...content.items, ...added],
        problem:
          tooMany > 0
            ? `You can add up to ${most} ${name}s. ${tooMany} ${tooMany === 1 ? "was" : "were"} not added.`
            : null,
      });
      proceed();
    },

    unfinished() {
      if (countOf("failed") > 0) {
        return `Some ${name}s were not added. Try them again or remove them.`;
      }
      return countOf("waiting") + countOf("sending") > 0
        ? `Wait until all your ${name}s are added.`
        : null;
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
      show({ problem: null });
      if (item && "saved" in item) {
        replace(key, () => ({ ...item, state: "removing" }));
        if (!(await succeeds(server.remove(item.saved.id)))) {
          replace(key, () => ({ ...item, state: "saved" }));
          return false;
        }
      }
      show({ items: content.items.filter((item) => item.key !== key) });
      return true;
    },
  };
}
