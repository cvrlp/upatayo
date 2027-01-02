import type { PhotoResponse } from "@upatayo/api-client";
import { beforeEach, expect, test } from "vitest";
import {
  createUploadList,
  NotAdded,
  type UploadList,
  type UploadServer,
} from "./upload-list";

interface Upload {
  name: string;
  progress: (share: number) => void;
  finish: () => void;
  fail: (reason: string, canRetry: boolean) => void;
}

const photo = (id: string): PhotoResponse => ({
  id,
  small: `${id}-small.jpg`,
  medium: `${id}-medium.jpg`,
  large: `${id}-large.jpg`,
  width: 1920,
  height: 1280,
});
const file = (name: string) => new File(["pixels"], name);
const files = (...names: string[]) => names.map(file);
const settled = () => new Promise((resolve) => setTimeout(resolve));

let uploads: Upload[];
let orders: string[][];
let removed: string[];
let server: UploadServer<PhotoResponse>;

beforeEach(() => {
  uploads = [];
  orders = [];
  removed = [];
  server = {
    send: ({ name }, progress) =>
      new Promise((resolve, reject) => {
        uploads.push({
          name,
          progress,
          finish: () => resolve(photo(name)),
          fail: (reason, canRetry) => reject(new NotAdded(reason, canRetry)),
        });
      }),
    order: async (ids) => {
      orders.push(ids);
      return null;
    },
    remove: async (id) => {
      removed.push(id);
      return null;
    },
  };
});

const listOf = (photos: PhotoResponse[]) =>
  createUploadList(photos, server, { name: "photo", most: 20 });
const shown = (list: UploadList<PhotoResponse>) =>
  list
    .current()
    .items.map((item) =>
      "saved" in item
        ? `${item.state} ${item.saved.id}`
        : `${item.state} ${item.file.name}`,
    );
const keyAt = (list: UploadList<PhotoResponse>, place: number) =>
  list.current().items[place]?.key ?? "";
const upload = (name: string) => {
  const found = uploads.findLast((upload) => upload.name === name);
  if (!found) throw new Error(`${name} is not being sent`);
  return found;
};

test("only three photos are sent at the same time", async () => {
  const list = listOf([]);

  list.add(files("a", "b", "c", "d", "e"));
  expect(uploads.map(({ name }) => name)).toEqual(["a", "b", "c"]);
  expect(shown(list)).toEqual([
    "sending a",
    "sending b",
    "sending c",
    "waiting d",
    "waiting e",
  ]);

  upload("b").finish();
  await settled();
  expect(uploads.map(({ name }) => name)).toEqual(["a", "b", "c", "d"]);
  expect(orders).toEqual([]);
});

test("photos keep the order in which they were chosen", async () => {
  const list = listOf([photo("old")]);

  list.add(files("a", "b", "c"));
  for (const name of ["c", "a", "b"]) {
    upload(name).finish();
    await settled();
  }

  expect(shown(list)).toEqual(["saved old", "saved a", "saved b", "saved c"]);
  expect(orders).toEqual([["old", "a", "b", "c"]]);
});

test("the progress of a photo is shown", () => {
  const list = listOf([]);
  let changes = 0;
  list.subscribe(() => changes++);

  list.add(files("a"));
  upload("a").progress(0.4);

  expect(list.current().items[0]).toMatchObject({ progress: 0.4 });
  expect(changes).toBeGreaterThan(1);
});

test("a photo that failed is tried again alone", async () => {
  const list = listOf([]);
  list.add(files("a", "b"));
  upload("a").fail("Check your connection.", true);
  upload("b").finish();
  await settled();
  expect(list.current().items[0]).toMatchObject({
    state: "failed",
    reason: "Check your connection.",
    canRetry: true,
  });
  expect(orders).toEqual([["b"]]);

  list.retry(keyAt(list, 0));
  upload("a").finish();
  await settled();

  expect(uploads.map(({ name }) => name)).toEqual(["a", "b", "a"]);
  expect(shown(list)).toEqual(["saved a", "saved b"]);
  expect(orders).toEqual([["b"], ["a", "b"]]);
});

test("an unexpected failure can be tried again", async () => {
  server.send = () => Promise.reject(new TypeError("x is not a function"));
  const list = listOf([]);

  list.add(files("a"));
  await settled();

  expect(list.current().items[0]).toMatchObject({
    state: "failed",
    reason: "This photo could not be added.",
    canRetry: true,
  });
});

test("a photo above 15 MB is refused before it is sent", () => {
  const list = listOf([]);
  const large = new File([new Uint8Array(15 * 1024 * 1024 + 1)], "large");

  list.add([large, file("a")]);

  expect(uploads.map(({ name }) => name)).toEqual(["a"]);
  expect(list.current().items[0]).toMatchObject({
    state: "failed",
    reason: "Use a photo of 15 MB or less.",
    canRetry: false,
  });
});

test("a home never gets too many photos", () => {
  const saved = Array.from({ length: 18 }, (_, place) => photo(`${place}`));
  const list = listOf(saved);

  list.add(files("a", "b", "c", "d"));

  expect(list.current().items).toHaveLength(20);
  expect(list.current().problem).toBe(
    "You can add up to 20 photos. 2 were not added.",
  );

  list.add(files("e"));
  expect(list.current().problem).toBe(
    "You can add up to 20 photos. 1 was not added.",
  );
});

test("files without an order are named as files", async () => {
  const { send, remove } = server;
  const list = createUploadList(
    [],
    { send, remove },
    { name: "file", most: 2 },
  );
  const large = new File([new Uint8Array(15 * 1024 * 1024 + 1)], "large");

  list.add([file("a"), large, file("b")]);
  expect(list.current().problem).toBe(
    "You can add up to 2 files. 1 was not added.",
  );
  expect(list.current().items[1]).toMatchObject({
    reason: "Use a file of 15 MB or less.",
  });

  upload("a").finish();
  await settled();
  expect(list.current().items[0]).toMatchObject({ state: "saved", name: "a" });
  expect(orders).toEqual([]);
});

test("a list with an unfinished photo says what to do", async () => {
  const list = listOf([photo("old")]);
  expect(list.unfinished()).toBeNull();

  list.add(files("a", "b"));
  expect(list.unfinished()).toBe("Wait until all your photos are added.");

  upload("a").fail("Check your connection.", true);
  expect(list.unfinished()).toBe("Wait until all your photos are added.");
  await settled();
  expect(list.unfinished()).toBe(
    "Some photos were not added. Try them again or remove them.",
  );

  list.remove(keyAt(list, 1));
  upload("b").finish();
  await settled();
  expect(list.unfinished()).toBeNull();
});

test("a moved photo is saved at once", async () => {
  const list = listOf([photo("a"), photo("b"), photo("c")]);

  list.move("c", 0);
  await settled();

  expect(shown(list)).toEqual(["saved c", "saved a", "saved b"]);
  expect(orders).toEqual([["c", "a", "b"]]);

  list.move("c", 0);
  await settled();
  expect(orders).toHaveLength(1);
});

test("a move during an upload is saved after it", async () => {
  const list = listOf([photo("a"), photo("b")]);
  list.add(files("c"));

  list.move("b", 0);
  await settled();
  expect(orders).toEqual([]);

  upload("c").finish();
  await settled();
  expect(orders).toEqual([["b", "a", "c"]]);
});

test("new photos wait until the order is saved", async () => {
  let finishOrder = () => {};
  server.order = () =>
    new Promise((resolve) => {
      finishOrder = () => resolve(null);
    });
  const list = listOf([photo("a"), photo("b")]);

  list.move("b", 0);
  list.add(files("c"));
  expect(uploads).toEqual([]);

  finishOrder();
  await settled();
  expect(uploads.map(({ name }) => name)).toEqual(["c"]);
});

test("an order that was not saved is reported and can be saved again", async () => {
  const save = server.order;
  server.order = async () => ({ message: "Please try again." });
  const list = listOf([photo("a"), photo("b")]);

  list.move("b", 0);
  await settled();
  expect(list.current().problem).toBe("Please try again.");

  server.order = save;
  list.move("b", 1);
  await settled();
  expect(list.current().problem).toBeNull();
  expect(orders).toEqual([["a", "b"]]);
});

test("a deleted photo disappears once the server has deleted it", async () => {
  const list = listOf([photo("a"), photo("b")]);

  const isRemoved = list.remove("a");
  expect(shown(list)).toEqual(["removing a", "saved b"]);
  expect(await isRemoved).toBe(true);

  expect(shown(list)).toEqual(["saved b"]);
  expect(removed).toEqual(["a"]);
});

test("a photo that could not be deleted stays", async () => {
  server.remove = async () => ({ message: "Please try again." });
  const list = listOf([photo("a")]);

  expect(await list.remove("a")).toBe(false);

  expect(shown(list)).toEqual(["saved a"]);
  expect(list.current().problem).toBe("Please try again.");
});

test("a photo that was never added is only taken off the page", async () => {
  const list = listOf([]);
  list.add(files("a"));
  upload("a").fail("Use a JPEG or PNG photo.", false);
  await settled();

  list.remove(keyAt(list, 0));

  expect(shown(list)).toEqual([]);
  expect(removed).toEqual([]);
});

test("what is wrong with the photos is shown until they change", async () => {
  const list = listOf([photo("a"), photo("b")]);
  list.add(files("c"));
  upload("c").fail("Check your connection.", true);
  await settled();

  const changes = [
    () => list.retry(keyAt(list, 2)),
    () => list.move("b", 0),
    () => list.add([]),
    () => list.remove("a"),
  ];
  for (const change of changes) {
    list.report("Add at least 3 photos.");
    expect(list.current().problem).toBe("Add at least 3 photos.");
    change();
    expect(list.current().problem).toBeNull();
  }
});
