import type { Page } from "@playwright/test";
import { expect, test } from "./test";

const website = "http://localhost:3000";
const laptop = { width: 1280, height: 800 };
const phone = { width: 390, height: 844 };
const metroManila = "120.9_14.35_121.2_14.8";

const map = (page: Page) =>
  page.getByRole("region", { name: "Homes on the map" });
const homes = (page: Page) =>
  page.getByRole("region", { name: "Homes", exact: true }).getByRole("article");
const prices = (page: Page) =>
  map(page).getByRole("button", { name: /^₱[\d,]+ a month$/ });
const groups = (page: Page) =>
  map(page).getByRole("button", { name: /^\d+ homes$/ });
const searchHere = (page: Page) =>
  page.getByRole("button", { name: "Search this area" });

async function homesOnMap(page: Page) {
  const inGroups = await groups(page).allInnerTexts();
  return (
    (await prices(page).count()) +
    inGroups.reduce((sum, text) => sum + Number.parseInt(text, 10), 0)
  );
}

async function drag(page: Page, across: number) {
  const box = await map(page).boundingBox();
  if (!box) throw new Error("The map is not visible.");
  const x = box.x + box.width / 2;
  const y = box.y + box.height * 0.7;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + across * box.width, y, { steps: 5 });
  await page.mouse.up();
}

test.describe("on a laptop", () => {
  test.use({ viewport: laptop });

  test("the map keeps the budget and the filters", async ({ page }) => {
    await page.goto(`${website}/?budget=30000&pets=1`);
    await expect(homes(page)).not.toHaveCount(0);
    const found = await homes(page).count();

    await page.getByRole("link", { name: "Show map" }).click();

    await expect(page).toHaveURL(/\/map\?.*budget=30000&pets=1/);
    await expect(homes(page)).toHaveCount(found);
    await expect.poll(() => homesOnMap(page)).toBe(found);
  });

  test("moving the map searches the new area", async ({ page }) => {
    await page.goto(`${website}/map?budget=50000&area=${metroManila}`);
    await expect.poll(() => homesOnMap(page)).toBeGreaterThan(1);
    await expect(searchHere(page)).toBeHidden();

    await drag(page, -0.45);
    await drag(page, -0.45);
    await searchHere(page).click();

    await expect(page).not.toHaveURL(new RegExp(metroManila));
    await expect(
      page.getByRole("heading", { name: "No homes in this area yet" }),
    ).toBeVisible();
    await expect(searchHere(page)).toBeHidden();

    await page.goBack();
    await expect.poll(() => homesOnMap(page)).toBeGreaterThan(1);
  });

  test("a group opens into its homes", async ({ page }) => {
    await page.goto(`${website}/map?budget=50000`);
    const largest = groups(page)
      .filter({ hasText: /^[3-9]|\d\d/ })
      .first();
    const inside = Number.parseInt(await largest.innerText(), 10);

    await largest.click();

    await expect(page).toHaveURL(/area=/);
    await expect.poll(() => homes(page).count()).toBeLessThan(13);
    const found = await homes(page).count();
    expect(found).toBeGreaterThanOrEqual(inside);
    await expect.poll(() => homesOnMap(page)).toBe(found);
  });

  test("a price on the map shows its home", async ({ page }) => {
    await page.goto(`${website}/map?place=1430300000`);
    const price = prices(page);
    await price.click();

    await expect(price).toHaveAttribute("aria-pressed", "true");
    const chosen = page.getByRole("region", { name: "Chosen home" });
    await expect(chosen).toContainText("Camp 7, Baguio");
    await chosen.getByRole("link").click();
    await expect(page).toHaveURL(/\/homes\//);

    await page.goBack();
    await expect(chosen).toContainText("Camp 7, Baguio");
    await chosen.getByRole("button", { name: "Close" }).click();
    await expect(chosen).toBeHidden();
  });

  test("another place moves the map there", async ({ page }) => {
    await page.goto(`${website}/map?budget=50000&area=${metroManila}`);
    await page.getByRole("combobox", { name: "Change place" }).click();
    await page.getByRole("option", { name: "Cebu City" }).click();

    await expect(page).toHaveURL(/place=0730600000/);
    await expect(page).not.toHaveURL(/area=/);
    await expect(homes(page)).toHaveCount(1);
    await expect(prices(page)).toBeInViewport();
  });

  test("without the map service the list still works", async ({ page }) => {
    await page.route("https://tiles.openfreemap.org/**", (route) =>
      route.abort(),
    );
    await page.goto(`${website}/map?budget=50000`);

    await expect(
      page.getByText("The map is not available right now."),
    ).toBeVisible();
    await expect(homes(page)).toHaveCount(13);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: phone, hasTouch: true });

  test("the map and the list show the same area", async ({ page }) => {
    await page.goto(`${website}/map?budget=50000&area=${metroManila}`);
    await expect(
      page.getByRole("heading", { name: "Map of homes for rent" }),
    ).toBeAttached();
    await expect(map(page)).toBeInViewport({ ratio: 1 });
    await expect(homes(page)).toHaveCount(0);
    await expect.poll(() => homesOnMap(page)).toBeGreaterThan(1);
    const found = await homesOnMap(page);

    await page.getByRole("link", { name: "Show list" }).click();

    await expect(page).toHaveURL(new RegExp(`^${website}/\\?.*${metroManila}`));
    await expect(homes(page)).toHaveCount(found);
    await expect(
      page.getByRole("combobox", { name: "Change place" }),
    ).toContainText("Map area");
  });

  test("a chosen home does not cover the map's credit", async ({ page }) => {
    await page.goto(`${website}/map?place=1430300000`);
    await prices(page).click();

    const chosen = page.getByRole("region", { name: "Chosen home" });
    await expect(chosen).toContainText("Camp 7, Baguio");
    const card = await chosen.boundingBox();
    const credit = await page.getByText("OCHA, PSA and NAMRIA").boundingBox();
    expect((card?.y ?? 0) + (card?.height ?? 0)).toBeLessThanOrEqual(
      credit?.y ?? 0,
    );
  });
});

test("the page of a home shows only the area it is in", async ({ page }) => {
  await page.goto(`${website}/homes/00000000-0000-4000-8000-000000000101`);
  const area = page.getByRole("region", { name: "Map of the area" });
  await area.scrollIntoViewIfNeeded();

  await expect(area.getByRole("button", { name: "Zoom in" })).toBeVisible();
  await expect(area.locator(".maplibregl-marker")).toHaveCount(0);
  await expect(page.getByText("somewhere inside the circle")).toBeVisible();
});
