import type { Page } from "@playwright/test";
import { fillLoginPage, tenant } from "./login";
import { expect, test } from "./test";

const website = "http://localhost:3000";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const slider = (page: Page) =>
  page.getByRole("slider", { name: "What you can pay each month" });
const placeSearch = (page: Page) =>
  page.getByRole("combobox", { name: "Change place" });
const placeField = (page: Page) =>
  page.getByRole("combobox", { name: "City or town" });
const account = (page: Page) => page.getByRole("link", { name: "Account" });
const homes = (page: Page) =>
  page.getByRole("region", { name: "Homes" }).getByRole("article");

test("the budget changes the count and the homes", async ({ page }) => {
  await page.goto(website);

  await expect(heading(page)).toHaveText("Homes up to ₱25,000 a month");
  await expect(homeIn(page, "Poblacion, Makati")).toBeVisible();
  await expect(homeIn(page, "Fort Bonifacio, Taguig")).toBeHidden();
  await expectCountOfHomes(page);

  await slider(page).fill("40000");

  await expect(heading(page)).toHaveText("Homes up to ₱40,000 a month");
  await expect(homeIn(page, "Fort Bonifacio, Taguig")).toBeVisible();
  await expect(page).toHaveURL(`${website}/?budget=40000`);
  await expectCountOfHomes(page);
});

test("the slider works with the keyboard", async ({ page }) => {
  await page.goto(website);
  await slider(page).focus();

  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(heading(page)).toHaveText("Homes up to ₱26,000 a month");

  await page.keyboard.press("End");
  await expect(heading(page)).toHaveText("Homes at any budget");
  await expect(homeIn(page, "Bel-Air, Makati")).toBeVisible();
});

test("the slider can be moved before the page is ready", async ({ page }) => {
  await page.route(/_next\/static\/.*\.js/, async (route) => {
    await new Promise((done) => setTimeout(done, 1_000));
    await route.continue();
  });
  await page.goto(website, { waitUntil: "commit" });

  await slider(page).fill("40000");

  await expect(heading(page)).toHaveText("Homes up to ₱40,000 a month");
  await expect(homeIn(page, "Fort Bonifacio, Taguig")).toBeVisible();
});

test("a place narrows the list and survives a reload", async ({ page }) => {
  await page.goto(website);
  await placeSearch(page).click();
  await placeField(page).fill("maka");
  await page.getByRole("option", { name: "Makati, Metro Manila" }).click();

  await expect(homes(page)).toHaveCount(1);
  await expect(homeIn(page, "Poblacion, Makati")).toBeVisible();

  await page.reload();
  await expect(homes(page)).toHaveCount(1);
  await expect(placeSearch(page)).toContainText("Makati");

  await page.goBack();
  await expect(homeIn(page, "Lahug, Cebu City")).toBeHidden();
  await expect(homeIn(page, "Camp 7, Baguio")).toBeVisible();
});

test("a place can be chosen with only the keyboard", async ({ page }) => {
  await page.goto(website);
  await placeSearch(page).focus();
  await page.keyboard.press("Enter");
  await expect(placeField(page)).toBeFocused();

  await page.keyboard.type("baguio");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");

  await expect(homes(page)).toHaveCount(1);
  await expect(homeIn(page, "Camp 7, Baguio")).toBeVisible();
  await expect(placeSearch(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("option", { name: "Baguio", selected: true }),
  ).toBeVisible();
  await expect(placeField(page)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(placeSearch(page)).toContainText("Iloilo City");
});

test("Enter waits for the places that were searched", async ({ page }) => {
  await page.route("**/api/places*", async (route) => {
    await new Promise((done) => setTimeout(done, 1_000));
    await route.continue();
  });
  await page.goto(`${website}/?place=0730600000`);
  await placeSearch(page).click();
  await expect(placeField(page)).toBeFocused();
  await page.keyboard.type("baguio");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(placeSearch(page)).toContainText("Cebu City");

  await page.keyboard.press("Enter");
  await expect(placeSearch(page)).toContainText("Baguio");
});

test("the place search says when it finds nothing or fails", async ({
  page,
}) => {
  await page.goto(website);
  await placeSearch(page).click();
  const field = placeField(page);

  await field.fill("zzzz");
  await expect(
    page.getByText("No city or town with this name. Check the spelling."),
  ).toBeVisible();

  await page.route("**/api/places*", (route) => route.abort());
  await field.fill("makati");
  await expect(
    page.getByText("The search did not work. Please try again."),
  ).toBeVisible();
  await expect(page.getByRole("option", { name: "Cebu City" })).toBeVisible();
});

test("a shared link opens with the same filters", async ({ page }) => {
  await page.goto(
    `${website}/?place=1300000000&budget=50000&bedrooms=2&pets=1&furnished=1&size=100&moveIn=2027-12-31`,
  );

  await expect(homes(page)).toHaveCount(1);
  await expect(homeIn(page, "Bel-Air, Makati")).toBeVisible();
  for (const name of ["2 or more", "Pets allowed", "Furnished"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name, pressed: true, exact: true }),
    ).toBeVisible();
  }

  await page.getByRole("button", { name: "More filters" }).click();
  await expect(page.getByLabel("Move in by")).toHaveValue("2027-12-31");
  await expect(page.getByLabel("Smallest size")).toHaveValue("100");
});

test("filters add up and Back removes the last one", async ({ page }) => {
  await page.goto(`${website}/?budget=50000`);

  await page.getByRole("button", { name: "Studio", exact: true }).click();
  await page.getByRole("button", { name: "Pets allowed" }).click();

  await expect(page).toHaveURL(`${website}/?budget=50000&bedrooms=0&pets=1`);
  await expect(homeIn(page, "Poblacion, Makati")).toBeVisible();
  await expect(homeIn(page, "San Antonio, Pasig")).toBeHidden();

  await page.goBack();
  await expect(homeIn(page, "San Antonio, Pasig")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pets allowed", pressed: false }),
  ).toBeVisible();
});

test("an empty budget offers the closest home", async ({ page }) => {
  await page.goto(`${website}/?budget=5000`);

  await expect(page.getByText("No homes at this budget yet")).toBeVisible();
  await expect(
    page.getByText("The closest match is ₱9,804 a month."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Show it" }).click();

  await expect(heading(page)).toHaveText("Homes up to ₱10,000 a month");
  await expect(homes(page)).toHaveCount(1);
});

test("filters without homes can be cleared", async ({ page }) => {
  await page.goto(`${website}/?place=1430300000&budget=50000&size=900`);

  await expect(page.getByText("No homes with these filters yet")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();

  await expect(homeIn(page, "Camp 7, Baguio")).toBeVisible();
  await expect(page).toHaveURL(`${website}/?place=1430300000&budget=50000`);
});

test("a late reply never replaces a newer one", async ({ page }) => {
  await page.goto(website);
  await page.route(/budget=40000/, async (route) => {
    await new Promise((done) => setTimeout(done, 1_500));
    await route.continue();
  });

  const late = page.waitForRequest(/budget=40000/);
  await slider(page).fill("40000");
  await late;
  await slider(page).fill("10000");
  await expect(homes(page)).toHaveCount(1);

  await page.waitForTimeout(2_000);
  await expect(heading(page)).toHaveText("Homes up to ₱10,000 a month");
  await expect(homes(page)).toHaveCount(1);
  await expect(page).toHaveURL(`${website}/?budget=10000`);
});

test("the photos of a home can be looked through", async ({ page }) => {
  await page.goto(website);
  const home = homeIn(page, "Poblacion, Makati");
  const photo = (number: number) =>
    home.getByRole("img", { name: `Bright white studio, ${number} of 5` });

  await home.scrollIntoViewIfNeeded();
  await expect(photo(1)).toBeInViewport();
  await expect(photo(2)).not.toBeInViewport();

  await expect(home.getByRole("img")).toHaveCount(2);

  await home.hover();
  await home.getByRole("button", { name: "Next photo" }).click();

  await expect(photo(2)).toBeInViewport({ ratio: 0.9 });
  await expect
    .poll(() =>
      photo(2).evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(photo(3)).toBeAttached();
});

test("photos are sent in a small modern format", async ({ page }) => {
  const photo = page.waitForResponse(/\/_next\/image/);
  await page.goto(website);

  expect((await photo).headers()["content-type"]).toBe("image/avif");
});

test("the website only prepares public photos", async ({ request }) => {
  for (const url of [
    "http://localhost:9000/upatayo-full-size-photos/photo.jpg",
    "http://localhost:8080/actuator/health",
    "https://example.com/photo.jpg",
  ]) {
    const reply = await request.get(`${website}/_next/image`, {
      params: { url, w: 640, q: 75 },
    });
    expect(reply.status(), url).toBe(400);
    expect(await reply.text()).toContain("not allowed");
  }
});

test("search engines get the homes in the first reply", async ({ request }) => {
  const reply = await request.get(website);

  const html = await reply.text();
  expect(html).toContain("Poblacion, Makati");
  expect(html).toContain("₱18,576");
});

test("without JavaScript the page says what is needed", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(website);

  await expect(page.getByRole("alert")).toHaveText(
    "Please turn on JavaScript to use upatayo.",
  );
  await page.close();
});

test("a page that does not exist says so", async ({ page }) => {
  const reply = await page.goto(`${website}/nowhere`);

  expect(reply?.status()).toBe(404);
  await expect(heading(page)).toHaveText("Page not found");
});

test.describe("coming back from another page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(website);
    await page.getByRole("link", { name: "Sign in" }).click();
    await fillLoginPage(page, tenant);
    await expect(account(page)).toBeVisible();
  });

  test("Back shows the homes as they were left", async ({ page }) => {
    const home = homeIn(page, "Poblacion, Makati");
    const secondPhoto = home.getByRole("img", { name: /, 2 of 5$/ });
    await home.hover();
    await home.getByRole("button", { name: "Next photo" }).click();
    await expect(secondPhoto).toBeInViewport({ ratio: 0.9 });

    await openAccount(page);
    await page.goBack();

    await expect(secondPhoto).toBeInViewport({ ratio: 0.9 });
  });

  test("Back forgets a budget that was not searched yet", async ({ page }) => {
    await slider(page).fill("40000");
    await openAccount(page);
    await page.goBack();

    await expect(heading(page)).toHaveText("Homes up to ₱25,000 a month");
    await expect(homeIn(page, "Fort Bonifacio, Taguig")).toBeHidden();
  });

  test("an open panel does not stay over the next page", async ({ page }) => {
    await openAccount(page);
    await page.goBack();
    await page.getByRole("button", { name: "More filters" }).click();
    await expect(page.getByLabel("Move in by")).toBeVisible();

    await page.goForward();

    await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();
    await expect(page.getByLabel("Move in by")).toBeHidden();
  });
});

async function openAccount(page: Page) {
  await account(page).dispatchEvent("click");
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();
}

function homeIn(page: Page, spot: string) {
  return homes(page).filter({ hasText: spot });
}

async function expectCountOfHomes(page: Page) {
  const count = await homes(page).count();
  await expect(page.getByText(`${count} homes`, { exact: true })).toBeVisible();
}
