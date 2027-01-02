import { randomFillSync } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";
import {
  addHome,
  addPhotos,
  choosePhotos,
  dragTo,
  main,
  newLandlord,
  photoAddresses,
  photos,
  savedPhotos,
  section,
  signIn,
  startAccount,
  website,
} from "./landlord";
import { expect, test } from "./test";

const landlord = newLandlord();
const uploads = "**/api/uploads/**";

async function choose(page: Page, photo: number, action: string) {
  await section(page, "Photos")
    .getByRole("button", { name: `Change photo ${photo}`, exact: true })
    .click();
  await page.getByRole("menuitem", { name: action }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

function picture(width: number, height: number) {
  const row = 1 + width * 3;
  const pixels = randomFillSync(Buffer.alloc(row * height));
  for (let y = 0; y < height; y++) pixels[y * row] = 0;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);

  const part = (type: string, content: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), content]);
    const size = Buffer.alloc(4);
    const check = Buffer.alloc(4);
    size.writeUInt32BE(content.length);
    check.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, check]);
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    part("IHDR", header),
    part("IDAT", deflateSync(pixels, { level: 0 })),
    part("IEND", Buffer.alloc(0)),
  ]);
}

test.describe.configure({ mode: "serial" });

test("photos are added in the chosen order and can be moved", async ({
  page,
}) => {
  await startAccount(page, landlord);
  await addHome(page);
  const all = section(page, "Photos");
  await addPhotos(page, "loft-1", "loft-2", "loft-3", "loft-4");
  await expect(photos(page).first()).toContainText("First photo");
  await page.reload();
  await expect(savedPhotos(page)).toHaveCount(4);
  const [first, second, third, fourth] = await photoAddresses(page);

  await choose(page, 4, "Make this the first photo");
  await expect(all.getByRole("status")).toHaveText("This is photo 1 of 4 now.");
  await expect
    .poll(() => photoAddresses(page))
    .toEqual([fourth, first, second, third]);
  await choose(page, 2, "Move later");
  await expect
    .poll(() => photoAddresses(page))
    .toEqual([fourth, second, first, third]);
  await expect(
    all.getByRole("button", { name: "Change photo 3" }),
  ).toBeFocused();

  await dragTo(page, photos(page).nth(0), photos(page).nth(2));
  const moved = [second, first, fourth, third];
  await expect.poll(() => photoAddresses(page)).toEqual(moved);
  await expect(all.getByRole("status")).toHaveText("This is photo 3 of 4 now.");

  await choose(page, 1, "Delete");
  await expect(savedPhotos(page)).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(savedPhotos(page)).toHaveCount(3);
  expect(await photoAddresses(page)).toEqual(moved.slice(1));

  await main(page).getByRole("link", { name: "Your homes" }).click();
  await expect(page).toHaveURL(`${website}/landlord`);
  await expect(main(page).getByRole("listitem").locator("img")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true });

  test("a photo is moved by holding it, and a swipe only scrolls", async ({
    page,
    context,
  }) => {
    await signIn(page, landlord);
    await main(page)
      .getByRole("link", { name: "Home without a title" })
      .click();
    await expect(savedPhotos(page)).toHaveCount(3);
    const before = await photoAddresses(page);
    const screen = await context.newCDPSession(page);
    const touch = async (type: "Start" | "Move" | "End", x = 0, y = 0) => {
      const touchPoints = type === "End" ? [] : [{ x, y }];
      await screen.send("Input.dispatchTouchEvent", {
        type: `touch${type}`,
        touchPoints,
      });
    };
    const drag = async (holdFor: number) => {
      await photos(page).first().scrollIntoViewIfNeeded();
      const from = await photos(page).nth(0).boundingBox();
      const to = await photos(page).nth(1).boundingBox();
      if (!from || !to) throw new Error("The photos are not visible.");
      const y = from.y + from.height / 2;
      await touch("Start", from.x + 50, y);
      await page.waitForTimeout(holdFor);
      for (const share of [0.2, 0.4, 0.6, 0.8, 1]) {
        await touch("Move", from.x + 50 + (to.x - from.x) * share, y - 5);
        await page.waitForTimeout(20);
      }
      await touch("End");
    };

    await drag(0);
    await page.waitForTimeout(400);
    expect(await photoAddresses(page)).toEqual(before);

    await drag(400);
    const [first, second, third] = before;
    await expect
      .poll(() => photoAddresses(page))
      .toEqual([second, first, third]);
  });
});

test("a photo that was not added can be tried again alone", async ({
  page,
}) => {
  await signIn(page, landlord);
  await addHome(page);
  let requests = 0;
  await page.route(uploads, (route) => {
    requests++;
    return requests === 2 ? route.abort() : route.continue();
  });

  await choosePhotos(page, "warm-1", "warm-2", "warm-3");
  await expect(savedPhotos(page)).toHaveCount(2);
  const failed = photos(page).filter({
    hasText: "Check your connection and try again.",
  });
  await expect(failed).toHaveCount(1);

  await failed.getByRole("button", { name: "Try again" }).click();
  await expect(savedPhotos(page)).toHaveCount(3);
  await expect(failed).toHaveCount(0);
  expect(requests).toBe(4);
});

test("a photo that is not accepted says why", async ({ page }) => {
  await signIn(page, landlord);
  await addHome(page);
  const input = section(page, "Photos").getByLabel("Add photos");

  await input.setInputFiles({
    name: "small.png",
    mimeType: "image/png",
    buffer: picture(300, 300),
  });
  await expect(photos(page)).toContainText([
    "Use a photo that is at least 640 pixels wide and high.",
  ]);
  await expect(photos(page).getByRole("button")).toHaveText(["Remove"]);
  await photos(page).getByRole("button", { name: "Remove" }).click();
  await expect(photos(page)).toHaveCount(0);

  await input.setInputFiles({
    name: "huge.png",
    mimeType: "image/png",
    buffer: picture(2400, 2200),
  });
  await expect(photos(page)).toContainText(["Use a photo of 15 MB or less."]);
});

test("a photo of 12 MB arrives whole", async ({ page }) => {
  await signIn(page, landlord);
  await addHome(page);
  const buffer = picture(2100, 2000);
  expect(buffer.length).toBeGreaterThan(12 * 1000 * 1000);

  await section(page, "Photos")
    .getByLabel("Add photos")
    .setInputFiles({ name: "large.png", mimeType: "image/png", buffer });

  await expect(savedPhotos(page)).toHaveCount(1);
});

test("leaving during an upload asks first", async ({ page }) => {
  let questions = 0;
  page.on("dialog", (dialog) => {
    questions++;
    return dialog.accept();
  });
  await signIn(page, landlord);
  await addHome(page);
  await page.route(uploads, () => {});
  await choosePhotos(page, "desk-studio-1");
  await expect(photos(page)).toHaveCount(1);

  await page.reload();

  expect(questions).toBe(1);
});

test("other websites and signed-out people cannot add photos", async ({
  page,
  request,
}) => {
  await signIn(page, landlord);
  const id = await addHome(page);
  const address = `${website}/api/uploads/homes/${id}/photos`;
  const multipart = {
    file: {
      name: "room.png",
      mimeType: "image/png",
      buffer: picture(700, 700),
    },
  };

  const fromElsewhere = await page.request.post(address, {
    headers: { origin: "https://evil.example" },
    multipart,
  });
  const signedOut = await request.post(address, {
    headers: { origin: website },
    multipart,
  });

  expect(fromElsewhere.status()).toBe(403);
  expect(signedOut.status()).toBe(401);
  await page.reload();
  await expect(savedPhotos(page)).toHaveCount(0);
});
