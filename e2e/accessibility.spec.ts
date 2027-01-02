import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { adminSite, openAdminSite, openAsAdmin } from "./admin";
import {
  addFinishedHome,
  addHome,
  main,
  newLandlord,
  register,
  section,
  sendButton,
  sendForApproval,
  sendId,
  website,
} from "./landlord";
import { expect, test } from "./test";

const loft = "/homes/00000000-0000-4000-8000-000000000101";
const goneHome = "/homes/00000000-0000-4000-8000-00000000ffff";

const sizes = [
  ["laptop", { width: 1280, height: 800 }],
  ["phone", { width: 375, height: 812 }],
] as const;

async function check(page: Page, what: string, ...ignored: string[]) {
  const { violations, incomplete } = await new AxeBuilder({ page })
    .options({ rules: { "target-size": { enabled: true } } })
    .disableRules(ignored)
    .analyze();
  const sameIds = incomplete.filter(({ id }) => id === "duplicate-id-aria");
  const problems = [...violations, ...sameIds].map(({ id, help, nodes }) => ({
    id,
    help,
    places: nodes.map(({ target }) => target.join(" ")),
  }));
  expect.soft(problems, what).toEqual([]);
}

test.describe.configure({ mode: "parallel" });

for (const [size, viewport] of sizes) {
  test.describe(`on a ${size}, everyone can use`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: "reduce" } });

    test("the pages for visitors", async ({ page }) => {
      const heading = page.getByRole("heading", { level: 1 });
      const dialog = page.getByRole("dialog");

      await page.goto(website);
      await expect(main(page).getByRole("article").first()).toBeVisible();
      await check(page, "homes");
      await page.getByRole("combobox", { name: "Change place" }).click();
      await page.getByRole("combobox", { name: "City or town" }).fill("maka");
      await expect(page.getByRole("option")).not.toHaveCount(0);
      await check(page, "choosing a place");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "More filters" }).click();
      await expect(page.getByLabel("Move in by")).toBeVisible();
      await check(page, "more filters");

      await page.goto(`${website}/?budget=5000`);
      await expect(page.getByText("No homes at this budget yet")).toBeVisible();
      await check(page, "no homes found");

      await page.goto(`${website}/map`);
      await expect(
        page.getByRole("button", { name: /^(\d+ homes|₱[\d,]+ a month)$/ }),
      ).not.toHaveCount(0);
      await check(page, "map");

      await page.goto(website + loft);
      await expect(heading).toBeVisible();
      await check(page, "a home");
      await page.getByRole("button", { name: "Show all 5 photos" }).click();
      await expect(dialog.getByRole("img")).toHaveCount(5);
      await check(page, "all photos");

      for (const path of [goneHome, "/saved", "/no-such-page"]) {
        await page.goto(website + path);
        await expect(heading).toBeVisible();
        await check(page, path);
      }
    });

    test("the pages for landlords and admins", async ({ page }) => {
      test.slow();
      const question = page.getByRole("alertdialog");
      const dialog = page.getByRole("dialog");

      await register(page, newLandlord());
      await page.getByRole("button", { name: "Start" }).click();
      await expect(main(page).getByRole("alert").first()).toBeVisible();
      await check(page, "starting as a landlord, with mistakes");
      await page.getByRole("radio", { name: "My own homes" }).click();
      await page.getByRole("textbox", { name: "Name" }).fill("Reyes Homes");
      await page.getByRole("button", { name: "Start" }).click();
      await expect(main(page)).toContainText("You have no homes yet.");
      await check(page, "no homes yet");

      await addHome(page);
      await sendButton(page).click();
      await expect(main(page).getByRole("alert").first()).toBeVisible();
      await check(page, "a new home, with mistakes");
      await main(page)
        .getByRole("button", { name: "Remove this home" })
        .click();
      await expect(question).toBeVisible();
      await check(page, "removing a home");
      await question.getByRole("button", { name: "Remove" }).click();
      await expect(main(page)).toContainText("You have no homes yet.");

      await page.goto(`${website}/landlord/verification`);
      await expect(section(page, "Status")).toBeVisible();
      await check(page, "sending an ID");
      await sendId(page);
      const home = await addFinishedHome(page, "House with a blue door");
      await check(page, "a finished home");
      await main(page).getByRole("button", { name: "Change photo 1" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await check(page, "changing a photo", "region");
      await page.keyboard.press("Escape");
      await sendForApproval(page);
      await check(page, "a home that waits");
      await page.goto(`${website}/landlord`);
      await expect(main(page).getByRole("listitem")).toHaveCount(1);
      await check(page, "homes of a landlord");
      await page.goto(`${website}/account`);
      await expect(page.getByText("Signed in as")).toBeVisible();
      await check(page, "account");

      await page.goto(adminSite);
      await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
      await check(page, "admin site, signed out");
      await openAdminSite(page, "/");
      await page.getByRole("button", { name: "Open" }).click();
      await expect(main(page)).toContainText("This is not a link to a home.");
      await check(page, "admin site, with a mistake");
      for (const path of ["/reviews", "/landlords"]) {
        await page.goto(adminSite + path);
        await expect(main(page).getByRole("listitem")).not.toHaveCount(0);
        await check(page, `waiting: ${path}`);
      }
      await openAsAdmin(page, home);
      await expect(section(page, "Proof")).toBeVisible();
      await check(page, "checking a home");
      await main(page).getByRole("button", { name: "Remove" }).click();
      await dialog.getByRole("button", { name: "Remove" }).click();
      await expect(dialog).toContainText("Write 10 to 1,000 characters.");
      await check(page, "giving a reason, with a mistake");
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await main(page)
        .getByRole("link", { name: "Check this landlord" })
        .click();
      await main(page).getByRole("button", { name: "Show file 1" }).click();
      await expect(section(page, "ID").getByRole("img")).toBeVisible();
      await check(page, "checking a landlord");
    });
  });
}
