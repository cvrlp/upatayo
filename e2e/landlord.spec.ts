import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { fillLoginPage, signOut, tenant } from "./login";
import { expect, test } from "./test";

const website = "http://localhost:3000";
const landlord = {
  email: `landlord-${randomUUID()}@upatayo.test`,
  password: randomUUID(),
};

const main = (page: Page) => page.getByRole("main");
const section = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

async function signIn(page: Page, returnTo = "/landlord") {
  await page.goto(`${website}/auth/login?returnTo=${returnTo}`);
  await fillLoginPage(page, landlord);
  await expect(page).toHaveURL(website + returnTo);
}

async function addHome(page: Page) {
  await main(page).getByRole("button", { name: "Add a home" }).click();
  await expect(page).toHaveURL(/\/landlord\/homes\/[0-9a-f-]{36}$/);
}

const saveButton = (page: Page) =>
  main(page).getByRole("button", { name: "Save" });

async function save(page: Page) {
  await saveButton(page).click();
  await expect(main(page).getByText(/^Saved at /)).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("a new landlord starts, saves a draft and finds it again", async ({
  page,
}) => {
  await page.goto(website);
  await page.getByRole("link", { name: "List your home" }).click();
  await page.getByRole("link", { name: "Register" }).click();
  for (const [name, value] of [
    [/^Email/, landlord.email],
    [/^Password/, landlord.password],
    [/^Confirm password/, landlord.password],
    [/^First name/, "Liza"],
    [/^Last name/, "Santos"],
  ] as const) {
    await page.getByRole("textbox", { name }).fill(value);
  }
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page).toHaveURL(`${website}/landlord`);

  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Enter a name.")).toBeVisible();
  await expect(
    page.getByText("Choose what kind of landlord you are."),
  ).toBeVisible();
  await page.getByRole("radio", { name: "My own homes" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Santos Homes");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(main(page)).toContainText("You have no homes yet.");

  await addHome(page);
  const about = section(page, "About the home");
  await about.getByRole("textbox", { name: "Title" }).fill("Corner flat");
  await about
    .getByRole("textbox", { name: "Description" })
    .fill("A quiet home.\nWith a balcony.");
  for (const _bedrooms of [0, 1, 2]) {
    await about.getByRole("button", { name: "More bedrooms" }).click();
  }
  await about.getByRole("button", { name: "More bathrooms" }).click();
  await about.getByRole("textbox", { name: "Floor area" }).fill("48");
  await about.getByRole("radio", { name: "Partly furnished" }).click();

  const address = section(page, "Address");
  await address.getByRole("combobox", { name: "City or town" }).fill("makati");
  await page.getByRole("option", { name: /^Makati/ }).click();
  await address.getByRole("combobox", { name: "Barangay" }).fill("pobla");
  await page.getByRole("option", { name: "Poblacion" }).click();
  await address
    .getByRole("textbox", { name: "Street address" })
    .fill("12 Example Street");
  await expect(address).toContainText("Move the map until the pin is");
  await address.getByRole("region", { name: "Map" }).press("ArrowUp");
  await expect(address).toContainText("The pin is set.");

  const price = section(page, "Price");
  await price.getByRole("textbox", { name: "Monthly rent" }).fill("15000");
  await expect(price).toContainText("Renters see ₱15,480 a month");
  await expect(price).toContainText("You receive the full ₱15,000");
  await price.getByRole("radio", { name: "No pets" }).click();
  await save(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Corner flat" }),
  ).toBeVisible();

  await page.goto(`${website}/account`);
  await signOut(page);
  await signIn(page);

  const home = main(page).getByRole("link", { name: "Corner flat" });
  await expect(main(page).getByRole("listitem")).toContainText([
    /Draft.*Poblacion, Makati.*₱15,000/s,
  ]);
  await home.click();
  await expect(about.getByRole("textbox", { name: "Description" })).toHaveValue(
    "A quiet home.\nWith a balcony.",
  );
  await expect(about.getByRole("textbox", { name: "Bedrooms" })).toHaveValue(
    "2",
  );
  await expect(
    about.getByRole("radio", { name: "Partly furnished" }),
  ).toBeChecked();
  await expect(
    address.getByRole("combobox", { name: "City or town" }),
  ).toHaveValue("Makati, Metro Manila");
  await expect(address.getByRole("combobox", { name: "Barangay" })).toHaveValue(
    "Poblacion",
  );
  await expect(address).toContainText("The pin is set.");
  await expect(
    price.getByRole("textbox", { name: "Monthly rent" }),
  ).toHaveValue("15,000");
  await expect(price.getByRole("radio", { name: "No pets" })).toBeChecked();
});

test("mistakes are shown at their fields and nothing typed is lost", async ({
  page,
}) => {
  await signIn(page);
  await addHome(page);
  const title = page.getByRole("textbox", { name: "Title" });
  const description = page.getByRole("textbox", { name: "Description" });
  const rent = page.getByRole("textbox", { name: "Monthly rent" });
  await title.fill("a".repeat(81));
  await description.fill("Close to the train.");
  await rent.fill("500");

  await saveButton(page).click();

  const tooLong = main(page).getByText("Use 80 characters or fewer.");
  const tooLow = main(page).getByText(
    "Enter a rent from ₱1,000 to ₱1,000,000.",
  );
  await expect(tooLong).toBeVisible();
  await expect(tooLow).toBeVisible();
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(description).toHaveValue("Close to the train.");

  await title.fill("Flat by the train");
  await rent.fill("9000");
  await expect(tooLong).toBeHidden();
  await expect(tooLow).toBeHidden();
  await page.getByRole("combobox", { name: "City or town" }).fill("baguio");
  await page.getByRole("option", { name: /^Baguio/ }).click();
  await saveButton(page).click();
  await expect(main(page).getByText("Choose a barangay.")).toBeVisible();

  await page.getByRole("combobox", { name: "Barangay" }).click();
  await page.getByRole("option").first().click();
  await save(page);
});

test("leaving with unsaved changes asks first", async ({ page }) => {
  let questions = 0;
  page.on("dialog", (dialog) => {
    questions++;
    return dialog.accept();
  });
  await signIn(page);
  await main(page).getByRole("link", { name: "Corner flat" }).click();
  const title = page.getByRole("textbox", { name: "Title" });
  await title.click();

  await page.reload();
  expect(questions).toBe(0);

  await title.fill("Corner flat with a view");
  await page.reload();
  expect(questions).toBe(1);

  await title.fill("Corner flat with a view");
  await save(page);
  await page.reload();
  expect(questions).toBe(1);
  await expect(title).toHaveValue("Corner flat with a view");
});

test("the list shows what was just saved", async ({ page }) => {
  await signIn(page);
  await main(page).getByRole("link", { name: "Corner flat" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("Corner flat");
  await save(page);

  await main(page).getByRole("link", { name: "Your homes" }).click();

  const home = main(page).getByRole("link", {
    name: "Corner flat",
    exact: true,
  });
  await expect(home).toBeVisible();
  await home.click();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue(
    "Corner flat",
  );
});

test("barangays that did not load can be tried again", async ({ page }) => {
  await signIn(page);
  await addHome(page);
  const requests = "**/api/places/*/barangays";
  await page.route(requests, (route) => route.abort());
  await page.getByRole("combobox", { name: "City or town" }).fill("makati");
  await page.getByRole("option", { name: /^Makati/ }).click();
  const barangay = page.getByRole("combobox", { name: "Barangay" });
  await barangay.click();
  await expect(
    page.getByText("The barangays could not be loaded. Please try again."),
  ).toBeVisible();

  await page.unroute(requests);
  await page.keyboard.press("Escape");
  await barangay.fill("pobla");

  await expect(page.getByRole("option", { name: "Poblacion" })).toBeVisible();
});

test("nothing typed is lost when the sign-in runs out", async ({
  page,
  context,
}) => {
  await signIn(page);
  await addHome(page);
  const title = page.getByRole("textbox", { name: "Title" });
  await title.fill("Home with a garden");
  await context.clearCookies({ name: /^(__Host-)?up_web/ });

  await saveButton(page).click();
  await expect(main(page).getByRole("alert")).toHaveText(
    "You are signed out. Sign in again in another tab, then try again.",
  );
  await expect(title).toHaveValue("Home with a garden");

  const other = await context.newPage();
  await other.goto(`${website}/auth/login?returnTo=/landlord`);
  await expect(main(other)).toContainText("Your homes");
  await save(page);
  await expect(main(page).getByRole("alert")).toBeEmpty();
});

test("every step works on a phone with only a keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await signIn(page);
  const moveTo = async (name: string | RegExp, role: string) => {
    const target = page.locator(":focus");
    for (let presses = 0; presses < 60; presses++) {
      await page.keyboard.press("Tab");
      const wanted = page.getByRole(role as "button", { name });
      if (await target.and(wanted).count()) return;
    }
    throw new Error(`The keyboard does not reach ${name}`);
  };

  await moveTo("Add a home", "button");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/landlord\/homes\//);
  await moveTo("Title", "textbox");
  await page.keyboard.type("Loft over the shop");
  await moveTo("Bedrooms", "textbox");
  await page.keyboard.press("ArrowUp");
  await moveTo("Not furnished", "radio");
  await page.keyboard.press("ArrowRight");

  await moveTo("City or town", "combobox");
  await page.keyboard.type("iloilo city");
  await expect(
    page.getByRole("option", { name: /^Iloilo City/ }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await moveTo("Barangay", "combobox");
  await page.keyboard.type("san");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Enter");
  await moveTo("Map", "region");
  await page.keyboard.press("ArrowLeft");
  await expect(section(page, "Address")).toContainText("The pin is set.");

  await moveTo("Monthly rent", "textbox");
  await page.keyboard.type("9500");
  await moveTo("Pets allowed", "radio");
  await page.keyboard.press("Space");
  await moveTo("Save", "button");
  await page.keyboard.press("Enter");
  await expect(main(page).getByText(/^Saved at /)).toBeVisible();

  await page.goto(`${website}/landlord`);
  await expect(main(page).getByRole("listitem").first()).toContainText(
    /Loft over the shop.*Iloilo City.*₱9,500/s,
  );
  const width = await page.evaluate(() => document.body.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test("other people cannot open the home", async ({ page }) => {
  await signIn(page);
  await main(page).getByRole("link", { name: "Corner flat" }).click();
  await expect(section(page, "Price")).toBeVisible();
  const address = page.url();
  await page.goto(`${website}/account`);
  await signOut(page);

  await page.goto(address);
  await fillLoginPage(page, tenant);

  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(main(page)).not.toContainText("Corner flat");
});
