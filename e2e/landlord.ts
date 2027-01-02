import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page } from "@playwright/test";
import { fillLoginPage } from "./login";

export type Role = Parameters<Page["getByRole"]>[0];
export type Landlord = ReturnType<typeof newLandlord>;

export const website = "http://localhost:3000";
const project = fileURLToPath(new URL("..", import.meta.url));
const samples = `${project}/dev/samples/photos`;

export const sampleFiles = (...names: string[]) =>
  names.map((name) => `${samples}/${name}.jpg`);
export const main = (page: Page) => page.getByRole("main");
export const section = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });
export const saveButton = (page: Page) =>
  main(page).getByRole("button", { name: "Save" });
export const sendButton = (page: Page) =>
  main(page).getByRole("button", { name: "Send for approval" });
export const photos = (page: Page) =>
  section(page, "Photos").getByRole("list").getByRole("listitem");
export const savedPhotos = (page: Page) =>
  section(page, "Photos").getByRole("button", { name: /^Change photo \d+$/ });

export const photoAddresses = (page: Page) =>
  photos(page)
    .getByRole("img")
    .evaluateAll((images) =>
      images.map((image) => (image as HTMLImageElement).src),
    );

export function newLandlord() {
  return {
    email: `landlord-${randomUUID()}@upatayo.test`,
    password: randomUUID(),
  };
}

export async function register(page: Page, { email, password }: Landlord) {
  await page.goto(website);
  await page.getByRole("link", { name: "List your home" }).click();
  await page.getByRole("link", { name: "Register" }).click();
  for (const [name, value] of [
    [/^Email/, email],
    [/^Password/, password],
    [/^Confirm password/, password],
    [/^First name/, "Liza"],
    [/^Last name/, "Santos"],
  ] as const) {
    await page.getByRole("textbox", { name }).fill(value);
  }
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page).toHaveURL(`${website}/landlord`);
}

export async function startAccount(page: Page, landlord: Landlord) {
  await register(page, landlord);
  await page.getByRole("radio", { name: "My own homes" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Santos Homes");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(main(page)).toContainText("You have no homes yet.");
}

export async function signIn(
  page: Page,
  landlord: Landlord,
  returnTo = "/landlord",
) {
  await page.goto(`${website}/auth/login?returnTo=${returnTo}`);
  await fillLoginPage(page, landlord);
  await expect(page).toHaveURL(website + returnTo);
}

export async function addHome(page: Page) {
  await main(page).getByRole("button", { name: "Add a home" }).click();
  await expect(page).toHaveURL(/\/landlord\/homes\/[0-9a-f-]{36}$/);
  return page.url().slice(-36);
}

export async function save(page: Page) {
  await saveButton(page).click();
  await expect(main(page).getByText(/^Saved at /)).toBeVisible();
}

export async function tabTo(page: Page, name: string | RegExp, role: Role) {
  const wanted = page.getByRole(role, { name, exact: true });
  for (let presses = 0; presses < 60; presses++) {
    await page.keyboard.press("Tab");
    if (await page.locator(":focus").and(wanted).count()) return;
  }
  throw new Error(`The keyboard does not reach ${name}`);
}

export async function choosePhotos(page: Page, ...names: string[]) {
  await section(page, "Photos")
    .getByLabel("Add photos")
    .setInputFiles(sampleFiles(...names));
}

export async function addPhotos(page: Page, ...names: string[]) {
  const before = await savedPhotos(page).count();
  await choosePhotos(page, ...names);
  await expect(savedPhotos(page)).toHaveCount(before + names.length);
}

export async function dragTo(page: Page, photo: Locator, place: Locator) {
  await photo.scrollIntoViewIfNeeded();
  const from = await photo.boundingBox();
  const to = await place.boundingBox();
  if (!from || !to) throw new Error("The photos are not visible.");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
}

export async function fillHome(page: Page, title: string) {
  const fill = (name: string, value: string) =>
    main(page).getByRole("textbox", { name, exact: true }).fill(value);

  await fill("Title", title);
  await fill("Description", "A quiet home close to the train.");
  await fill("Bedrooms", "2");
  await fill("Bathrooms", "1");
  await fill("Floor area", "48");
  await main(page).getByRole("radio", { name: "Not furnished" }).click();

  const address = section(page, "Address");
  await address.getByRole("combobox", { name: "City or town" }).fill("basco");
  await page.getByRole("option", { name: /^Basco/ }).click();
  await address.getByRole("combobox", { name: "Barangay" }).click();
  await page.getByRole("option").first().click();
  await fill("Street address", "12 Example Street");
  await address.getByRole("region", { name: "Map" }).press("ArrowUp");
  await expect(address).toContainText("The pin is set.");

  await fill("Monthly rent", "15000");
  await fill("Security deposit", "2");
  await fill("Advance rent", "1");
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await main(page)
    .getByLabel("Renters can move in from")
    .fill(nextMonth.toISOString().slice(0, 10));
  await main(page).getByRole("radio", { name: "No pets" }).click();
}

export async function addFinishedHome(page: Page, title: string) {
  const id = await addHome(page);
  await fillHome(page, title);
  await addPhotos(page, "bay-1", "bay-2", "bay-3");
  return id;
}

export async function sendForApproval(page: Page) {
  await sendButton(page).click();
  await expect(section(page, "Status")).toContainText("Waiting for approval");
}

export function approve(homeId: string) {
  changeHome(homeId, "status = 'PUBLISHED', published_at = now()");
}

export function sendBack(homeId: string, reason: string) {
  changeHome(homeId, `status = 'DRAFT', admin_note = '${reason}'`);
}

export function removeAsAdmin(homeId: string, reason: string) {
  changeHome(homeId, `status = 'REMOVED', admin_note = '${reason}'`);
}

export function takeOffline(homeId: string) {
  changeHome(homeId, "status = 'REMOVED'");
}

function changeHome(homeId: string, change: string) {
  const sql = `update listings.listing set ${change} where id = '${homeId}'`;
  const psql = ["psql", "-U", "upatayo", "-d", "upatayo", "-c", sql];
  const answer = execFileSync(
    "docker",
    ["compose", "exec", "-T", "db", ...psql],
    { cwd: project, encoding: "utf8" },
  );
  expect(answer.trim()).toBe("UPDATE 1");
}
