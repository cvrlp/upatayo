import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

interface Realm {
  users: { email: string; credentials: { value: string }[] }[];
}

export const tenant = person("upatayo-realm", "tenant@upatayo.test");
export const admin = person("upatayo-staff-realm", "admin@upatayo.test");

export async function fillLoginPage(
  page: Page,
  { email, password }: { email: string; password: string },
) {
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
}

export async function signOut(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
}

function person(realmFile: string, email: string) {
  const file = new URL(`../dev/keycloak/${realmFile}.json`, import.meta.url);
  const { users }: Realm = JSON.parse(readFileSync(file, "utf8"));
  const password = users.find((user) => user.email === email)?.credentials[0]
    ?.value;
  if (!password) throw new Error(`${email} is not in ${realmFile}.json`);
  return { email, password };
}
