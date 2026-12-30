import { expect, test } from "@playwright/test";
import { admin, fillLoginPage, signOut, tenant } from "./login";

const website = "http://localhost:3000";
const adminSite = "http://localhost:3001";

test("staff sign in to the admin site", async ({ page }) => {
  await page.goto(adminSite);
  await page.getByRole("link", { name: "Sign in" }).click();
  await fillLoginPage(page, admin);

  await expect(page).toHaveURL(`${adminSite}/`);
  await expect(page.getByText(`Signed in as ${admin.email}`)).toBeVisible();
});

test("a tenant cannot sign in to the admin site", async ({ page }) => {
  await page.goto(adminSite);
  await page.getByRole("link", { name: "Sign in" }).click();
  await fillLoginPage(page, tenant);

  await expect(page.getByText("Invalid username or password.")).toBeVisible();

  await page.goto(adminSite);
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("website and admin sign-ins do not affect each other", async ({
  page,
}) => {
  await page.goto(`${website}/account`);
  await fillLoginPage(page, tenant);
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();

  await page.goto(`${adminSite}/auth/login`);
  await fillLoginPage(page, admin);
  await expect(page.getByText(`Signed in as ${admin.email}`)).toBeVisible();

  await signOut(page);

  await page.goto(website);
  await page.getByRole("link", { name: "Account" }).click();
  await expect(page.getByText(`Signed in as ${tenant.email}`)).toBeVisible();
});
