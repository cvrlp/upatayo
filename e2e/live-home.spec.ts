import type { APIRequestContext } from "@playwright/test";
import { approve, approveLandlordOf } from "./admin";
import {
  addFinishedHome,
  addPhotos,
  choosePhotos,
  dragTo,
  main,
  newLandlord,
  photoAddresses,
  photos,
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
let home = "";

const isPublic = async (request: APIRequestContext) => {
  const response = await request.get(
    `http://localhost:8080/api/v1/homes/${home}`,
  );
  return response.ok();
};

test.describe.configure({ mode: "serial" });

test.afterAll(() => {
  if (home) takeOffline(home);
});

test("a live home is paused, shown again and marked as rented", async ({
  page,
  request,
}) => {
  await startAccountWithId(page, landlord);
  home = await addFinishedHome(page, "House on the hill");
  await sendForApproval(page);
  await approveLandlordOf(page, home);
  await approve(page, home);
  await page.goto(`${website}/landlord/homes/${home}`);
  const status = section(page, "Status");
  await expect(status).toContainText("Live");
  await expect(status.getByRole("link", { name: "See it" })).toHaveAttribute(
    "href",
    `/homes/${home}`,
  );
  expect(await isPublic(request)).toBe(true);

  for (const [action, state, seen] of [
    ["Pause", "Paused", false],
    ["Show it again", "Live", true],
    ["Mark as rented", "Rented", false],
    ["List it again", "Live", true],
  ] as const) {
    await status.getByRole("button", { name: action }).click();
    await expect(status).toContainText(state);
    await expect(status).toBeFocused();
    expect(await isPublic(request)).toBe(seen);
  }
});

test("a new price is live at once, other changes need approval again", async ({
  page,
  request,
}) => {
  await signIn(page, landlord, `/landlord/homes/${home}`);
  const status = section(page, "Status");
  const title = page.getByRole("textbox", { name: "Title" });
  const question = page.getByRole("alertdialog");

  await page.getByRole("textbox", { name: "Monthly rent" }).fill("16000");
  await save(page);
  await expect(status).toContainText("Live");

  await title.fill("House with a view");
  await saveButton(page).click();
  await expect(question).toContainText("This hides your home");
  await question.getByRole("button", { name: "Go back" }).click();
  await expect(question).toBeHidden();
  await expect(title).toHaveValue("House with a view");
  expect(await isPublic(request)).toBe(true);

  await saveButton(page).click();
  await question.getByRole("button", { name: "Continue" }).click();
  await expect(status).toContainText("Draft");
  await expect(main(page).getByText(/^Saved at /)).toBeVisible();
  expect(await isPublic(request)).toBe(false);
});

test("new photos of a live home need approval again", async ({
  page,
  request,
}) => {
  await signIn(page, landlord, `/landlord/homes/${home}`);
  await sendForApproval(page);
  await approve(page, home);
  await page.goto(`${website}/landlord/homes/${home}`);
  const status = section(page, "Status");
  const question = page.getByRole("alertdialog");

  await choosePhotos(page, "bay-4");
  await question.getByRole("button", { name: "Go back" }).click();
  await expect(question).toBeHidden();
  await expect(savedPhotos(page)).toHaveCount(3);
  await expect(status).toContainText("Live");

  const before = await photoAddresses(page);
  await dragTo(page, photos(page).nth(0), photos(page).nth(2));
  await question.getByRole("button", { name: "Go back" }).click();
  await expect(question).toBeHidden();
  await expect.poll(() => photoAddresses(page)).toEqual(before);
  await expect(status).toContainText("Live");

  await page.route("**/api/uploads/**", (route) => route.abort());
  await choosePhotos(page, "bay-4");
  await question.getByRole("button", { name: "Continue" }).click();
  await photos(page).getByRole("button", { name: "Remove" }).click();
  await expect(photos(page)).toHaveCount(3);
  await expect(question).toBeHidden();
  await expect(status).toContainText("Live");
  await page.unroute("**/api/uploads/**");

  await choosePhotos(page, "bay-4");
  await question.getByRole("button", { name: "Continue" }).click();
  await expect(savedPhotos(page)).toHaveCount(4);
  await expect(status).toContainText("Draft");
  expect(await isPublic(request)).toBe(false);

  await addPhotos(page, "bay-5");
  await expect(question).toBeHidden();
});
