import type { Page } from "@playwright/test";
import { expect, test } from "./test";

const website = "http://localhost:3000";
const loft = `${website}/homes/00000000-0000-4000-8000-000000000101`;
const noHome = `${website}/homes/00000000-0000-4000-8000-00000000ffff`;
const phone = { width: 390, height: 844 };

const cost = (page: Page) => page.getByRole("region", { name: "Monthly cost" });
const card = (page: Page, spot: string) =>
  page
    .getByRole("region", { name: "Homes" })
    .getByRole("article")
    .filter({ hasText: spot });

test("a card opens the home with the same price", async ({ page }) => {
  await page.goto(website);
  await expect(card(page, "Poblacion, Makati")).toContainText("₱18,576");

  await page.getByRole("link", { name: "Poblacion, Makati" }).click();

  await expect(page).toHaveURL(/\/homes\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Bright white studio" }),
  ).toBeVisible();
  await expect(cost(page)).toContainText("₱18,576 a month");
});

test("a photo on a card opens the home too", async ({ page }) => {
  await page.goto(website);
  await card(page, "Poblacion, Makati").getByRole("img").first().click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Bright white studio" }),
  ).toBeVisible();
});

test("paying in cash takes the service fee away", async ({ page }) => {
  await page.goto(loft);
  await expect(cost(page)).toContainText("₱39,216 a month");
  await expect(cost(page)).toContainText("₱38,000");
  await expect(cost(page)).toContainText("₱1,216");

  await cost(page).getByText("Pay in cash").click();

  await expect(cost(page)).toContainText("₱38,000 a month");
  await expect(cost(page)).toContainText("None");
  await expect(cost(page)).not.toContainText("₱1,216");
});

test("a home says everything needed before moving in", async ({ page }) => {
  await page.goto(loft);

  for (const text of [
    "52 square meters",
    "Available now",
    "No smoking inside.",
    "deposit of ₱76,000",
    "1 month of rent in advance",
    "You get the exact address",
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
});

test("all photos can be opened, and Back closes them", async ({ page }) => {
  await page.goto(loft);
  await page.getByRole("button", { name: "Show all 5 photos" }).click();

  const photos = page.getByRole("dialog");
  await expect(photos.getByRole("img")).toHaveCount(5);

  await page.goBack();
  await expect(photos).toBeHidden();
  await expect(page).toHaveURL(loft);
});

test("a chosen photo is the one in view", async ({ page }) => {
  await page.goto(loft);
  await page.getByRole("button", { name: /, 4 of 5$/ }).click();

  const photos = page.getByRole("dialog");
  await expect(photos.getByRole("img", { name: /, 4 of 5$/ })).toBeInViewport();

  await photos.getByRole("button", { name: "Close" }).click();
  await expect(photos).toBeHidden();
  await expect(page).toHaveURL(loft);
});

test("Back to homes leads back to the search it came from", async ({
  page,
}) => {
  await page.goto(`${website}/?budget=40000&furnished=1`);
  await card(page, "Poblacion, Makati").getByRole("link").last().click();
  await expect(cost(page)).toBeVisible();

  await page.getByRole("link", { name: "Back to homes" }).click();
  await expect(page).toHaveURL(`${website}/?budget=40000&furnished=1`);
});

test("a home stays open when the slider was just moved", async ({ page }) => {
  await page.goto(website);
  const slider = page.getByRole("slider");
  const link = page.getByRole("link", { name: "Poblacion, Makati" });
  await expect(link).toBeVisible();

  await slider.press("ArrowLeft");
  await link.dispatchEvent("click");
  await expect(cost(page)).toBeVisible();

  await page.waitForTimeout(1_000);
  await expect(cost(page)).toBeVisible();
  await expect(page).toHaveURL(/\/homes\//);
});

test("Back to homes leads to the start after opening a shared link", async ({
  page,
}) => {
  await page.goto(loft);
  await page.getByRole("link", { name: "Back to homes" }).click();
  await expect(page).toHaveURL(`${website}/`);
});

test("a home that is gone answers 404 and leads to other homes", async ({
  page,
  request,
}) => {
  for (const address of [noHome, `${website}/homes/anything`]) {
    const reply = await request.get(address);
    expect(reply.status()).toBe(404);
    expect(reply.headers()).toHaveProperty("content-security-policy");
  }

  await page.goto(noHome);
  await expect(
    page.getByRole("heading", { name: "This home is no longer available" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("This home is no longer available | upatayo");

  await page.getByRole("link", { name: "See other homes" }).click();
  await expect(page).toHaveURL(`${website}/`);
});

test("a shared link shows the name, the price and a photo", async ({
  request,
}) => {
  const reply = await request.get(loft, {
    headers: { "user-agent": "facebookexternalhit/1.1" },
  });
  const head = (await reply.text()).split("</head>")[0] ?? "";
  const shared = (name: string) =>
    head.match(new RegExp(`property="og:${name}" content="([^"]+)"`))?.[1];

  expect(shared("title")).toBe(
    "Loft with tall windows in Fort Bonifacio, Taguig",
  );
  expect(shared("description")).toContain("₱39,216 a month");
  expect(shared("url")).toBe(loft);
  expect((await request.get(shared("image") ?? "")).ok()).toBe(true);
});

test("the page fits a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto(loft);
  await expect(cost(page)).toBeInViewport();

  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBe(phone.width);
});
