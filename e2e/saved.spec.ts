import type { APIRequestContext, Page } from "@playwright/test";
import { fillLoginPage, tenant } from "./login";
import { expect, test } from "./test";

const website = "http://localhost:3000";
const phone = { width: 390, height: 844 };
const studio = {
  id: "00000000-0000-4000-8000-000000000102",
  title: "Bright white studio",
};
const baguio = {
  id: "00000000-0000-4000-8000-000000000111",
  title: "Flat with glass walls",
};

const main = (page: Page) => page.getByRole("main");
const heart = (page: Page, { title }: { title: string }) =>
  page.getByRole("button", { name: `Save ${title}` });
const savedHomes = (page: Page) =>
  page.getByRole("region", { name: "Saved homes" }).getByRole("article");

async function signIn(page: Page, returnTo: string) {
  await page.goto(
    `${website}/auth/login?returnTo=${encodeURIComponent(returnTo)}`,
  );
  await fillLoginPage(page, tenant);
  await expect(page).toHaveURL(website + returnTo);
}

function send(
  request: APIRequestContext,
  method: "PUT" | "DELETE",
  home: { id: string },
  origin = website,
) {
  return request.fetch(`${website}/api/saved/${home.id}`, {
    method,
    headers: { origin },
  });
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await signIn(page, "/saved");
  const noHomes = main(page).getByText("You have no saved homes yet.");
  await expect(noHomes.or(savedHomes(page).first())).toBeVisible();

  for (const link of await savedHomes(page).getByRole("link").all()) {
    const address = await link.getAttribute("href");
    const id = address?.match(/[0-9a-f-]{36}/)?.[0];
    if (id) await send(page.request, "DELETE", { id });
  }
  await page.close();
});

test.afterEach(async ({ page }) => {
  for (const home of [studio, baguio]) {
    await send(page.request, "DELETE", home);
  }
});

test("a visitor signs in to save and comes back to the saved home", async ({
  page,
}) => {
  const search = `${website}/?budget=40000&furnished=1`;
  await page.goto(search);
  await heart(page, studio).click();
  await fillLoginPage(page, tenant);

  await expect(page).toHaveURL(search);
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Home saved.")).toBeVisible();

  await page.reload();
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "true");
  await expect(heart(page, baguio)).toHaveAttribute("aria-pressed", "false");
});

test("going back from the sign-in page saves nothing", async ({ page }) => {
  await page.goto(website);
  await heart(page, studio).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();

  await page.goBack();

  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "false");
  await expect(page).toHaveURL(`${website}/`);
});

test("a home saved on its own page is on the Saved page", async ({ page }) => {
  await signIn(page, `/homes/${studio.id}`);
  await Promise.all([
    page.waitForResponse("**/api/saved/*"),
    page.getByRole("button", { name: "Save", exact: true }).click(),
  ]);
  await expect(
    page.getByRole("button", { name: "Saved", exact: true }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Saved", exact: true }).click();

  await expect(savedHomes(page)).toHaveCount(1);
  await expect(savedHomes(page)).toContainText("Poblacion, Makati");
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "true");

  await Promise.all([
    page.waitForResponse("**/api/saved/*"),
    heart(page, studio).click(),
  ]);
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "false");
  await expect(savedHomes(page)).toHaveCount(1);

  await savedHomes(page).getByRole("link").last().click();
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeVisible();
  await page.goto(`${website}/saved`);
  await expect(
    main(page).getByText("You have no saved homes yet."),
  ).toBeVisible();
});

test("a home that cannot be saved says so", async ({ page }) => {
  await signIn(page, "/");
  await page.route("**/api/saved/*", (route) => route.abort());

  await heart(page, studio).click();

  await expect(
    page.getByText("This home could not be saved. Please try again."),
  ).toBeVisible();
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "false");
});

test("the last of many quick taps counts", async ({ page }) => {
  await signIn(page, "/");
  const answered: string[] = [];
  await page.route("**/api/saved/*", async (route) => {
    const isFirst = answered.length === 0;
    await new Promise((done) => setTimeout(done, isFirst ? 500 : 0));
    await route.fulfill({ response: await route.fetch() });
    answered.push(route.request().method());
  });

  for (let tap = 0; tap < 3; tap++) await heart(page, studio).click();
  await expect.poll(() => answered).toEqual(["PUT", "DELETE", "PUT"]);

  await page.reload();
  await expect(heart(page, studio)).toHaveAttribute("aria-pressed", "true");
});

test("visitors see how to get saved homes", async ({ page }) => {
  await page.goto(`${website}/saved`);
  await expect(main(page)).toContainText("Sign in to see the homes you saved.");

  await main(page).getByRole("link", { name: "Sign in" }).click();
  await fillLoginPage(page, tenant);

  await expect(page).toHaveURL(`${website}/saved`);
  await expect(
    main(page).getByText("You have no saved homes yet."),
  ).toBeVisible();
});

test("other websites and visitors cannot change saved homes", async ({
  page,
}) => {
  expect((await send(page.request, "PUT", studio)).status()).toBe(401);

  await signIn(page, "/");
  const other = "https://evil.example";
  expect((await send(page.request, "PUT", studio, other)).status()).toBe(403);
  expect((await send(page.request, "DELETE", studio, other)).status()).toBe(
    403,
  );
  expect((await send(page.request, "PUT", studio)).status()).toBe(204);
  const unknown = { id: "00000000-0000-4000-8000-00000000ffff" };
  expect((await send(page.request, "PUT", unknown)).status()).toBe(404);
});

test("the bar on a phone leads to homes, saved homes and the account", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await signIn(page, "/");
  const bar = page.getByRole("navigation", { name: "Main" });

  await bar.getByRole("link", { name: "Saved" }).click();
  await expect(page).toHaveURL(`${website}/saved`);
  await expect(bar.getByRole("link", { name: "Saved" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await bar.getByRole("link", { name: "Account" }).click();
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();

  await bar.getByRole("link", { name: "Homes" }).click();
  await expect(page).toHaveURL(`${website}/`);

  const lastHome = main(page).getByRole("article").last();
  await expect(lastHome).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const card = await lastHome.boundingBox();
  const top = (await bar.boundingBox())?.y ?? 0;
  expect((card?.y ?? 0) + (card?.height ?? 0)).toBeLessThan(top);
});
