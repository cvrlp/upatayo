import type { Page } from "@playwright/test";
import {
  adminSite,
  approveLandlordOf,
  decide,
  openAdminSite,
  openAsAdmin,
  openWaiting,
  removeAsAdmin,
} from "./admin";
import {
  addFinishedHome,
  addPhotos,
  choosePhotos,
  main,
  newLandlord,
  save,
  saveButton,
  savedPhotos,
  section,
  sendForApproval,
  signIn,
  startAccountWithId,
  takeOffline,
  website,
} from "./landlord";
import { expect, test } from "./test";

const landlord = newLandlord();
const title = `House by the river ${landlord.email.slice(9, 17)}`;
let home = "";

const editHome = (page: Page) =>
  signIn(page, landlord, `/landlord/homes/${home}`);
const openPublicPage = (page: Page) =>
  page.goto(`${website}/homes/${home}`, { waitUntil: "domcontentloaded" });

test.describe.configure({ mode: "serial" });

test.afterAll(() => {
  if (home) takeOffline(home);
});

test("the review pages are only for admins", async ({ request }) => {
  const paths = ["/reviews", "/homes/00000000-0000-4000-8000-000000000001"];
  for (const path of paths) {
    const reply = await request.get(adminSite + path, { maxRedirects: 0 });
    expect(reply.status()).toBe(307);
    expect(reply.headers().location).toContain("/auth/login?returnTo=");
  }
});

test("a new home is checked and sent back with a reason", async ({ page }) => {
  await startAccountWithId(page, landlord);
  home = await addFinishedHome(page, title);
  await sendForApproval(page);

  await openAdminSite(page, "/");
  await main(page)
    .getByRole("link", { name: /homes? (is|are) waiting/ })
    .click();
  const row = await openWaiting(page, title);
  await expect(row).toContainText("New");
  await row.getByRole("link").click();

  await expect(page).toHaveURL(`${adminSite}/homes/${home}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  const status = section(page, "Status");
  await expect(status).toContainText("Waiting for approval");
  await expect(status).toContainText("Santos Homes");
  await expect(section(page, "Rent")).toContainText("₱15,000");
  const address = section(page, "Address");
  await expect(address).toContainText("12 Example Street");
  await address.scrollIntoViewIfNeeded();
  await expect(address.getByRole("region", { name: "Map" })).toBeVisible();

  await expect(status).toContainText(
    "Approve the ID of this landlord before you approve this home.",
  );
  await expect(
    main(page).getByRole("button", { name: "Approve" }),
  ).toBeHidden();
  const proof = section(page, "Proof");
  const download = page.waitForEvent("download");
  await proof.getByRole("link", { name: "Download file 1" }).click();
  expect(await (await download).failure()).toBeNull();

  const images = section(page, "Photos").getByRole("img");
  await expect(images).toHaveCount(3);
  await expect
    .poll(() =>
      images.evaluateAll((all) =>
        all.every((image) => (image as HTMLImageElement).naturalWidth > 0),
      ),
    )
    .toBe(true);

  const sendBack = main(page).getByRole("button", { name: "Send back" });
  const dialog = page.getByRole("dialog");
  await sendBack.click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(sendBack).toBeFocused();

  await decide(page, "Send back", "No");
  await expect(dialog).toContainText("Write 10 to 1,000 characters.");
  await expect(dialog.getByRole("textbox")).toBeFocused();
  await dialog.getByRole("textbox").fill("Say how far the train is.");
  await dialog.getByRole("button", { name: "Send back" }).click();
  await expect(dialog).toBeHidden();
  await expect(status).toBeFocused();
  await expect(status).toContainText("Draft");
  await expect(status).toContainText("Say how far the train is.");
  await expect(
    main(page).getByRole("button", { name: "Approve" }),
  ).toBeHidden();
});

test("a fixed home is approved and everyone can see it", async ({
  page,
  browser,
}) => {
  await editHome(page);
  await expect(section(page, "Status")).toContainText(
    "Say how far the train is.",
  );
  await page
    .getByRole("textbox", { name: "Description" })
    .fill("A quiet home, 5 minutes from the train.");
  await save(page);
  await sendForApproval(page);

  await approveLandlordOf(page, home);
  await main(page).getByRole("link", { name: "Back to the home" }).click();
  await expect(page).toHaveURL(`${adminSite}/homes/${home}`);
  await main(page).getByRole("button", { name: "Approve" }).click();
  await expect(section(page, "Status")).toContainText("Live");

  const visitor = await browser.newPage();
  await openPublicPage(visitor);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(title);
  await visitor.close();
});

test("an admin sees what changed since the last approval", async ({ page }) => {
  await editHome(page);
  await page.getByRole("textbox", { name: "Bedrooms" }).fill("3");
  await saveButton(page).click();
  const question = page.getByRole("alertdialog");
  await question.getByRole("button", { name: "Continue" }).click();
  await expect(section(page, "Status")).toContainText("Draft");
  await addPhotos(page, "bay-4");
  await sendForApproval(page);

  await openAsAdmin(page, home);
  await expect(section(page, "Status")).toContainText(
    /Changed since .+: bedrooms, photos\./,
  );
  await expect(section(page, "Home")).toContainText("Before: 2");
  await expect(
    main(page).getByRole("button", { name: "Approve" }),
  ).toBeVisible();
  const photos = section(page, "Photos");
  await expect(photos).toContainText("1 photo is new.");
  await expect(photos.getByRole("listitem")).toHaveCount(4);
  await expect(
    photos.getByRole("listitem").filter({ hasText: "New" }),
  ).toHaveCount(1);
});

test("an admin cannot approve something they have not seen", async ({
  page,
}) => {
  await openAsAdmin(page, home);

  const other = await page.context().newPage();
  await editHome(other);
  await section(other, "Status")
    .getByRole("button", { name: "Take it back" })
    .click();
  await choosePhotos(other, "bay-5");
  await expect(savedPhotos(other)).toHaveCount(5);
  await sendForApproval(other);

  await main(page).getByRole("button", { name: "Approve" }).click();
  await expect(main(page).getByRole("alert")).toContainText(
    "This page is out of date. Reload it to see the latest.",
  );
  await page.reload();
  await expect(section(page, "Photos")).toContainText("2 photos are new.");
  await main(page).getByRole("button", { name: "Approve" }).click();
  await expect(section(page, "Status")).toContainText("Live");
});

test("a live home is opened with its link and removed", async ({
  page,
  request,
}) => {
  await openAdminSite(page, "/");
  const link = page.getByRole("textbox", { name: "Link to a home" });
  const open = page.getByRole("button", { name: "Open" });
  await link.fill("https://example.com");
  await open.click();
  await expect(main(page)).toContainText("This is not a link to a home.");
  await link.fill(`${website}/homes/${home}?photo=2`);
  await open.click();
  await expect(page).toHaveURL(`${adminSite}/homes/${home}`);
  await expect(
    main(page).getByRole("button", { name: "Send back" }),
  ).toBeHidden();

  const reason = "These photos are from another website.";
  await removeAsAdmin(page, home, reason);
  await expect(section(page, "Status").getByRole("button")).toHaveCount(0);
  await expect(section(page, "Photos").getByRole("img")).toHaveCount(0);
  const reply = await request.get(`http://localhost:8080/api/v1/homes/${home}`);
  expect(reply.status()).toBe(404);

  await editHome(page);
  const status = section(page, "Status");
  await expect(status).toContainText("We removed this home");
  await expect(status).toContainText(reason);
  await expect(main(page).getByRole("button")).toHaveCount(0);
  await expect(main(page).getByRole("textbox")).toHaveCount(0);
});

test("a home that does not exist is not found", async ({ page }) => {
  await openAsAdmin(page, "00000000-0000-4000-8000-00000000ffff");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});
