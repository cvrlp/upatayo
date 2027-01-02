import {
  addFinishedHome,
  addHome,
  addPhotos,
  choosePhotos,
  main,
  newLandlord,
  removeAsAdmin,
  sampleFiles,
  save,
  saveButton,
  savedPhotos,
  section,
  sendBack,
  sendButton,
  sendForApproval,
  signIn,
  startAccount,
  tabTo,
  website,
} from "./landlord";
import { expect, test } from "./test";

const landlord = newLandlord();
let finishedHome = "";

test.describe.configure({ mode: "serial" });

test("everything that is missing is shown when a home is sent", async ({
  page,
}) => {
  await startAccount(page, landlord);
  await addHome(page);

  await sendButton(page).click();

  const photoSection = section(page, "Photos");
  await expect(photoSection.getByText("Add at least 3 photos.")).toBeVisible();
  await expect(photoSection.getByLabel("Add photos")).toBeFocused();
  for (const missing of [
    "Enter a title.",
    "Describe the home.",
    "Choose a city or town.",
    "Enter the street address.",
    "Enter the monthly rent.",
    "Choose a move-in date.",
  ]) {
    await expect(main(page).getByText(missing)).toBeVisible();
  }
  await expect(main(page).getByRole("alert")).toHaveText([
    "Add at least 3 photos.",
    "Check the parts in red, then send it again.",
  ]);
  await expect(section(page, "Status")).toContainText("Draft");

  await addPhotos(page, "glass-1", "glass-2", "glass-3");
  await expect(photoSection.getByText("Add at least 3 photos.")).toBeHidden();
  await sendButton(page).click();
  await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
});

test("a pin that is missing leads to the map", async ({ page }) => {
  await signIn(page, landlord);
  finishedHome = await addFinishedHome(page, "Flat by the sea");
  const address = section(page, "Address");
  await address.getByRole("combobox", { name: "Barangay" }).click();
  await page.getByRole("option").nth(1).click();
  await expect(address).toContainText("Move the map until the pin is");

  await sendButton(page).click();

  await expect(address.getByText("Place the pin on the map.")).toBeVisible();
  const map = address.getByRole("region", { name: "Map" });
  await expect(map).toBeFocused();
  await map.press("ArrowUp");
  await expect(address.getByText("Place the pin on the map.")).toBeHidden();
  await save(page);
});

test("a home that waits for approval cannot be changed until it is taken back", async ({
  page,
}) => {
  await signIn(page, landlord, `/landlord/homes/${finishedHome}`);
  await sendForApproval(page);

  const status = section(page, "Status");
  await expect(status).toBeFocused();
  await expect(status).toBeInViewport();
  await expect(page.getByRole("textbox", { name: "Title" })).toBeDisabled();
  await expect(
    page.getByRole("combobox", { name: "City or town" }),
  ).toBeDisabled();
  await expect(page.getByRole("radio", { name: "No pets" })).toBeDisabled();
  await expect(saveButton(page)).toBeHidden();
  await expect(sendButton(page)).toBeHidden();
  await expect(savedPhotos(page)).toHaveCount(0);
  await expect(section(page, "Photos").getByLabel("Add photos")).toBeHidden();
  await page.goto(`${website}/landlord`);
  await expect(main(page).getByRole("listitem")).toContainText([
    /Waiting for approval/,
    /Draft/,
  ]);
  await page.goBack();

  await status.getByRole("button", { name: "Take it back" }).click();
  await expect(status).toContainText("Draft");
  await expect(page.getByRole("textbox", { name: "Title" })).toBeEnabled();
  await expect(savedPhotos(page)).toHaveCount(3);
  await expect(sendButton(page)).toBeVisible();
});

test("a home is not sent before all photos are added", async ({ page }) => {
  await signIn(page, landlord, `/landlord/homes/${finishedHome}`);
  let interrupt = async () => {};
  await page.route("**/api/uploads/**", (route) => {
    interrupt = () => route.abort();
  });
  await choosePhotos(page, "glass-4");
  const all = section(page, "Photos");

  await sendButton(page).click();
  await expect(
    all.getByText("Wait until all your photos are added."),
  ).toBeVisible();

  await interrupt();
  await expect(all.getByText("Check your connection")).toBeVisible();
  await sendButton(page).click();
  await expect(
    all.getByText("Some photos were not added. Try them again or remove them."),
  ).toBeVisible();
  await expect(section(page, "Status")).toContainText("Draft");

  await all.getByRole("button", { name: "Remove" }).click();
  await expect(savedPhotos(page)).toHaveCount(3);
});

test("a home that was sent back says why", async ({ page }) => {
  await signIn(page, landlord, `/landlord/homes/${finishedHome}`);
  await sendForApproval(page);
  sendBack(finishedHome, "Add a photo of the kitchen.");

  await page.reload();
  const status = section(page, "Status");
  await expect(status).toContainText("Add a photo of the kitchen.");

  await sendForApproval(page);
  await expect(status).not.toContainText("Add a photo of the kitchen.");
});

test("photos and approval work on a phone with only a keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await signIn(page, landlord, `/landlord/homes/${finishedHome}`);
  const status = section(page, "Status");
  await tabTo(page, "Take it back", "button");
  await page.keyboard.press("Enter");
  await expect(status).toContainText("Draft");

  await tabTo(page, "Change photo 3", "button");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Change photo 1" }),
  ).toBeFocused();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitem", { name: "Move later" }),
  ).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(savedPhotos(page)).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Change photo 1" }),
  ).toBeFocused();

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(section(page, "Photos").getByLabel("Add photos")).toBeFocused();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (await chooser).setFiles(sampleFiles("glass-5"));
  await expect(savedPhotos(page)).toHaveCount(3);

  await tabTo(page, "Send for approval", "button");
  await page.keyboard.press("Enter");
  await expect(status).toContainText("Waiting for approval");
  const width = await page.evaluate(() => document.body.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test("a removed home is gone", async ({ page }) => {
  const address = `/landlord/homes/${finishedHome}`;
  await signIn(page, landlord, address);
  const remove = main(page).getByRole("button", { name: "Remove this home" });
  const question = page.getByRole("alertdialog");

  await remove.click();
  await expect(question).toContainText("You cannot undo this.");
  const keep = question.getByRole("button", { name: "Keep it" });
  await expect(keep).toBeFocused();
  await keep.click();
  await expect(question).toBeHidden();
  await expect(remove).toBeFocused();

  await remove.click();
  await question.getByRole("button", { name: "Remove" }).click();
  await expect(page).toHaveURL(`${website}/landlord`);
  await expect(main(page)).not.toContainText("Flat by the sea");
  await page.goto(website + address);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("a home that we removed says why", async ({ page }) => {
  await signIn(page, landlord);
  const home = await addHome(page);
  removeAsAdmin(home, "These photos are from another website.");

  await page.goto(`${website}/landlord`);
  const card = main(page).getByRole("listitem").filter({ hasText: "Removed" });
  await card.getByRole("link").click();

  const status = section(page, "Status");
  await expect(status).toContainText("We removed this home");
  await expect(status).toContainText("These photos are from another website.");
  await expect(main(page).getByRole("button")).toHaveCount(0);
  await expect(main(page).getByRole("textbox")).toHaveCount(0);
});
