import { adminSite, decide, openAdminSite, openWaiting } from "./admin";
import { pdf } from "./files";
import {
  main,
  newLandlord,
  section,
  signIn,
  startAccountWithId,
  website,
} from "./landlord";
import { expect, test } from "./test";

const landlord = newLandlord();
const name = `Cruz Rentals ${landlord.email.slice(9, 17)}`;
const idPage = "/landlord/verification";
const someId = "00000000-0000-4000-8000-00000000ffff";
let account = "";

test.describe.configure({ mode: "serial" });

test("IDs are only for admins", async ({ page, request }) => {
  for (const path of ["/landlords", `/landlords/${someId}`]) {
    const reply = await request.get(adminSite + path, { maxRedirects: 0 });
    expect(reply.status()).toBe(307);
    expect(reply.headers().location).toContain("/auth/login?returnTo=");
  }

  for (const kind of ["landlords", "homes"]) {
    const file = `${adminSite}/api/files/${kind}/${someId}/${someId}`;
    const open = (site: string) =>
      request.get(file, { headers: { "sec-fetch-site": site } });
    expect((await open("same-origin")).status()).toBe(401);
    expect((await open("cross-site")).status()).toBe(403);
  }

  await openAdminSite(page, `/landlords/${someId}`);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("an ID is opened only after a click and sent back with a reason", async ({
  page,
}) => {
  await startAccountWithId(page, landlord, name);
  const opened: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/files/")) opened.push(request.url());
  });

  await openAdminSite(page, "/");
  await main(page)
    .getByRole("link", { name: /landlords? (is|are) waiting/ })
    .click();
  const row = await openWaiting(page, name);
  await expect(row).toContainText("Rents out their own homes");
  await row.getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  account = page.url().slice(-36);
  const status = section(page, "Status");
  await expect(status).toContainText("Waiting for approval");
  await expect(section(page, "Account")).toContainText(landlord.email);

  const files = section(page, "ID");
  const image = files.getByRole("img");
  await expect(files).toContainText(
    "We keep a permanent record every time you open a file.",
  );
  expect(opened).toEqual([]);
  const reply = page.waitForResponse(/\/api\/files\//);
  await files.getByRole("button", { name: "Show file 1" }).click();
  const headers = (await reply).headers();
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["content-security-policy"]).toContain("sandbox");
  await expect
    .poll(() => image.evaluate((file: HTMLImageElement) => file.naturalWidth))
    .toBeGreaterThan(600);
  await files.getByRole("button", { name: "Hide file 1" }).click();
  await expect(image).toBeHidden();
  await files.getByRole("button", { name: "Show file 1" }).click();
  await expect(image).toBeVisible();
  expect(opened).toHaveLength(1);

  await decide(page, "Send back", "The name on the card is hard to read.");
  await expect(status).toBeFocused();
  await expect(status).toContainText("Sent back");
  await expect(status).toContainText("The name on the card is hard to read.");
  await expect(status.getByRole("button")).toHaveCount(0);
  expect(opened).toHaveLength(1);
});

test("a landlord sends another ID, and it is approved", async ({ page }) => {
  await signIn(page, landlord);
  await expect(main(page)).toContainText("We sent your ID back to you.");
  await main(page).getByRole("link", { name: "See why" }).click();
  const status = section(page, "Status");
  await expect(status).toContainText("The name on the card is hard to read.");
  await main(page).getByRole("button", { name: "Delete file 1" }).click();
  await expect(main(page).getByRole("listitem")).toHaveCount(0);
  await expect(main(page).getByLabel("Add files")).toBeFocused();
  await main(page)
    .getByLabel("Add files")
    .setInputFiles([pdf("passport.pdf")]);
  await expect(
    main(page).getByRole("button", { name: "Delete file 1" }),
  ).toBeVisible();
  await main(page).getByRole("button", { name: "Send your ID" }).click();
  await expect(status).toContainText("Waiting for approval");
  await expect(status).not.toContainText("The name on the card");

  await openAdminSite(page, `/landlords/${account}`);
  const download = page.waitForEvent("download");
  await main(page).getByRole("link", { name: "Download file 1" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  await main(page).getByRole("button", { name: "Approve" }).click();
  await expect(status).toBeFocused();
  await expect(status).toContainText("Approved");

  await page.goto(`${website}/landlord`);
  await expect(main(page)).toContainText("We approved your ID.");
  await page.goto(website + idPage);
  await expect(status).toContainText("Approved");
  await expect(
    main(page).getByRole("button", { name: "Send your ID" }),
  ).toBeHidden();
  await expect(
    main(page).getByRole("button", { name: "Delete file 1" }),
  ).toBeHidden();
});

test("an approval is taken back", async ({ page }) => {
  await openAdminSite(page, `/landlords/${account}`);

  await decide(page, "Take back approval", "This is the ID of someone else.");

  const status = section(page, "Status");
  await expect(status).toContainText("Sent back");
  await expect(status).toContainText("This is the ID of someone else.");
});
