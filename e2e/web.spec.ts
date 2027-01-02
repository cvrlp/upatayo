import { fillLoginPage, signOut, tenant } from "./login";
import { expect, test } from "./test";

const website = "http://localhost:3000";

test("a tenant signs in, sees their email and signs out", async ({ page }) => {
  await page.goto(website);
  await page.getByRole("link", { name: "Sign in" }).click();
  await fillLoginPage(page, tenant);

  await page.getByRole("link", { name: "Account" }).click();
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();

  await signOut(page);

  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
});

test("the account page sends visitors to sign in and back", async ({
  page,
  request,
}) => {
  const reply = await request.get(`${website}/account`, { maxRedirects: 0 });
  expect(reply.status()).toBe(307);

  await page.goto(`${website}/account`);
  await fillLoginPage(page, tenant);

  await expect(page).toHaveURL(`${website}/account`);
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();
});

test("a click after the sign-in has ended asks to sign in once and comes back", async ({
  page,
  context,
}) => {
  await page.goto(`${website}/account`);
  await fillLoginPage(page, tenant);
  await page.goto(website);
  const account = page.getByRole("link", { name: "Account" });
  await expect(account).toBeVisible();
  await context.clearCookies();
  const signIns: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/auth/login")) signIns.push(request.url());
  });

  await account.click();
  await fillLoginPage(page, tenant);

  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();
  expect(signIns).toHaveLength(1);
});
