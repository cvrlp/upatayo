import { expect, type Page } from "@playwright/test";
import { main, section } from "./landlord";
import { admin, fillLoginPage } from "./login";

export const adminSite = "http://localhost:3001";

export async function openAdminSite(page: Page, path: string) {
  await page.goto(`${adminSite}/auth/login?returnTo=${path}`);
  if (!page.url().startsWith(adminSite)) await fillLoginPage(page, admin);
  await expect(page).toHaveURL(adminSite + path);
}

export const openAsAdmin = (page: Page, homeId: string) =>
  openAdminSite(page, `/homes/${homeId}`);

export async function approve(page: Page, homeId: string) {
  await openAsAdmin(page, homeId);
  await main(page).getByRole("button", { name: "Approve" }).click();
  await expect(section(page, "Status")).toContainText("Live");
}

export async function sendBack(page: Page, homeId: string, reason: string) {
  await openAsAdmin(page, homeId);
  await decide(page, "Send back", reason);
  await expect(section(page, "Status")).toContainText("Draft");
}

export async function removeAsAdmin(
  page: Page,
  homeId: string,
  reason: string,
) {
  await openAsAdmin(page, homeId);
  await decide(page, "Remove", reason);
  await expect(section(page, "Status")).toContainText("Removed");
}

export async function decide(
  page: Page,
  decision: "Send back" | "Remove",
  reason: string,
) {
  await main(page).getByRole("button", { name: decision }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(reason);
  await dialog.getByRole("button", { name: decision }).click();
}
