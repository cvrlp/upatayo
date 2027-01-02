import type { APIRequestContext, Page } from "@playwright/test";
import { pdf } from "./files";
import {
  addFinishedHome,
  addHome,
  main,
  newLandlord,
  sampleFiles,
  section,
  sendForApproval,
  signIn,
  startAccount,
  tabTo,
  updateOne,
  website,
} from "./landlord";
import { expect, test } from "./test";

const landlord = newLandlord();
const uploads = "**/api/uploads/**";
const idPage = "/landlord/verification";

const status = (page: Page) => section(page, "Status");
const files = (page: Page) => main(page).getByRole("listitem");
const chooseFiles = (page: Page) => main(page).getByLabel("Add files");
const deleteButtons = (page: Page) =>
  main(page).getByRole("button", { name: /^Delete file \d+$/ });
const sendButton = (page: Page) =>
  main(page).getByRole("button", { name: "Send your ID" });

async function addFiles(page: Page, ...names: string[]) {
  const before = await deleteButtons(page).count();
  await chooseFiles(page).setInputFiles(sampleFiles(...names));
  await expect(deleteButtons(page)).toHaveCount(before + names.length);
}

function decide(change: string) {
  updateOne(
    `update identity.verification set decided_at = now(), ${change} where landlord_account_id = ${accountOf(landlord.email)}`,
  );
}

const accountOf = (email: string) =>
  `(select landlord_account_id from identity.landlord_member join identity.user_account on user_account.id = user_id where email = '${email}')`;

test.describe("one landlord", () => {
  test.describe.configure({ mode: "serial" });

  test("a landlord sends an ID", async ({ page }) => {
    await startAccount(page, landlord);
    await main(page).getByRole("link", { name: "Send your ID" }).click();
    await expect(page).toHaveURL(website + idPage);
    await expect(status(page)).toContainText("Not sent");
    await expect(main(page)).toContainText(
      "Only our review team can open your files.",
    );

    await sendButton(page).click();
    await expect(main(page).getByText("Add a photo of your ID.")).toBeVisible();
    await expect(chooseFiles(page)).toBeFocused();

    await addFiles(page, "bay-1", "bay-2");
    await expect(main(page).getByText("Add a photo of your ID.")).toBeHidden();
    await expect(files(page)).toContainText(["bay-1.jpg", "bay-2.jpg"]);
    await expect(chooseFiles(page)).toBeHidden();
    await main(page).getByRole("button", { name: "Delete file 1" }).click();
    await expect(deleteButtons(page)).toHaveCount(1);
    await expect(files(page)).toContainText(["bay-2.jpg"]);
    await expect(deleteButtons(page)).toBeFocused();

    await page.reload();
    await expect(files(page)).toContainText([/^Photo/]);
    await main(page).getByRole("link", { name: "Your homes" }).click();
    await expect(main(page)).toContainText("We have not received your ID yet.");
    await page.goBack();

    await sendButton(page).click();
    await expect(status(page)).toContainText("Waiting for approval");
    await expect(status(page)).toBeFocused();
    await expect(files(page)).toHaveCount(1);
    await expect(deleteButtons(page)).toHaveCount(0);
    await expect(chooseFiles(page)).toBeHidden();
    await expect(sendButton(page)).toBeHidden();
    await main(page).getByRole("link", { name: "Your homes" }).click();
    await expect(main(page)).toContainText("We are checking your ID.");
  });

  test("an ID that was sent back says why and is sent again", async ({
    page,
  }) => {
    decide("status = 'RETURNED', reason = 'The name is hard to read.'");
    await signIn(page, landlord);
    await expect(main(page)).toContainText("We sent your ID back to you.");
    await main(page).getByRole("link", { name: "See why" }).click();
    await expect(status(page)).toContainText("The name is hard to read.");

    await main(page).getByRole("button", { name: "Delete file 1" }).click();
    await expect(files(page)).toHaveCount(0);
    await expect(chooseFiles(page)).toBeFocused();
    await addFiles(page, "bay-3");
    await sendButton(page).click();

    await expect(status(page)).toContainText("Waiting for approval");
    await expect(status(page)).not.toContainText("The name is hard to read.");
  });

  test("an ID that was checked needs nothing more", async ({ page }) => {
    decide("status = 'VERIFIED'");
    await signIn(page, landlord);
    await expect(main(page)).toContainText("We have checked your ID.");

    await page.goto(website + idPage);

    await expect(status(page)).toContainText("Checked");
    await expect(deleteButtons(page)).toHaveCount(0);
    await expect(sendButton(page)).toBeHidden();
  });
});

test("an ID is sent on a phone with only a keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await startAccount(page, newLandlord());
  await tabTo(page, "Send your ID", "link");
  await page.keyboard.press("Enter");
  await expect(status(page)).toContainText("Not sent");

  await tabTo(page, "Send your ID", "button");
  await page.keyboard.press("Enter");
  await expect(chooseFiles(page)).toBeFocused();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (await chooser).setFiles([pdf(`${"license ".repeat(12)}.pdf`)]);
  await expect(deleteButtons(page)).toHaveCount(1);
  const width = await page.evaluate(() => document.body.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
  await tabTo(page, "Send your ID", "button");
  await page.keyboard.press("Enter");

  await expect(status(page)).toContainText("Waiting for approval");
});

test("an ID is not sent before every file is added", async ({ page }) => {
  await startAccount(page, newLandlord());
  await page.goto(website + idPage);
  await chooseFiles(page).setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an ID"),
  });
  await expect(files(page)).toContainText([
    "Use a JPEG or PNG photo, or a PDF.",
  ]);
  await expect(files(page).getByRole("button")).toHaveText(["Remove"]);
  await sendButton(page).click();
  await expect(
    main(page).getByText(
      "Some files were not added. Try them again or remove them.",
    ),
  ).toBeVisible();
  await files(page).getByRole("button", { name: "Remove" }).click();

  let interrupt = async () => {};
  await page.route(
    uploads,
    (route) => {
      interrupt = () => route.abort();
    },
    { times: 1 },
  );
  await chooseFiles(page).setInputFiles(sampleFiles("glass-2"));
  await expect(files(page).getByRole("progressbar")).toBeVisible();
  await sendButton(page).click();
  await expect(
    main(page).getByText("Wait until all your files are added."),
  ).toBeVisible();
  await interrupt();
  await expect(files(page)).toContainText([
    "Check your connection and try again.",
  ]);
  await files(page).getByRole("button", { name: "Try again" }).click();
  await expect(deleteButtons(page)).toHaveCount(1);

  await chooseFiles(page).setInputFiles([pdf("a.pdf"), pdf("b.pdf")]);
  await expect(main(page)).toContainText(
    "You can add up to 2 files. 1 was not added.",
  );
  await expect(deleteButtons(page)).toHaveCount(2);
});

test("only the owner of the account can send an ID", async ({ page }) => {
  const member = newLandlord();
  await startAccount(page, member);
  updateOne(
    `update identity.landlord_member set role = 'MEMBER' where landlord_account_id = ${accountOf(member.email)}`,
  );

  await page.goto(website + idPage);

  await expect(status(page)).toContainText(
    "Ask the owner of this landlord account to send their ID.",
  );
  await expect(chooseFiles(page)).toBeHidden();
  await expect(sendButton(page)).toBeHidden();
});

test("proof is added to a home and stays while we check it", async ({
  page,
}) => {
  await startAccount(page, newLandlord());
  await addFinishedHome(page, "House with a garden");
  const proof = section(page, "Proof");
  const controls = proof.getByRole("button", { name: /^Delete file/ });
  await expect(proof).toContainText(
    "Only our review team can open your files.",
  );

  await proof.getByLabel("Add files").setInputFiles([pdf("title.pdf")]);
  await expect(controls).toHaveCount(1);
  await proof.getByLabel("Add files").setInputFiles(sampleFiles("glass-3"));
  await expect(controls).toHaveCount(2);
  await expect(proof.getByRole("listitem")).toContainText([
    "title.pdf",
    "glass-3.jpg",
  ]);

  await sendForApproval(page);
  await expect(proof.getByRole("listitem")).toHaveCount(2);
  await expect(controls).toHaveCount(0);
  await expect(proof.getByLabel("Add files")).toBeHidden();

  await page.getByRole("button", { name: "Take it back" }).click();
  await page.reload();
  await expect(proof.getByRole("listitem")).toContainText([/^PDF/, /^Photo/]);
  await controls.first().click();
  await expect(controls).toHaveCount(1);
  await expect(proof.getByRole("listitem")).toContainText([/^Photo/]);
});

test("a home is not sent before its proof is added", async ({ page }) => {
  await startAccount(page, newLandlord());
  await addHome(page);
  const proof = section(page, "Proof");
  await page.route(uploads, () => {});
  await proof.getByLabel("Add files").setInputFiles([pdf("title.pdf")]);

  await main(page).getByRole("button", { name: "Send for approval" }).click();

  await expect(
    proof.getByText("Wait until all your files are added."),
  ).toBeVisible();
  await expect(main(page).getByText("Enter a title.")).toBeHidden();
});

test("other websites and other people cannot add files", async ({
  page,
  browser,
  request,
}) => {
  await startAccount(page, newLandlord());
  const homeId = await addHome(page);
  await page.goto(website + idPage);
  const upload = page.waitForRequest(uploads);
  await addFiles(page, "glass-4");
  const stranger = await browser.newPage();
  await startAccount(stranger, newLandlord());

  for (const address of [
    (await upload).url(),
    `${website}/api/uploads/homes/${homeId}/proof`,
  ]) {
    const statusFor = async (sender: APIRequestContext, origin = website) => {
      const answer = await sender.post(address, {
        headers: { origin },
        multipart: { file: pdf("title.pdf") },
      });
      return answer.status();
    };
    expect(await statusFor(page.request, "https://evil.example")).toBe(403);
    expect(await statusFor(request)).toBe(401);
    expect(await statusFor(stranger.request)).toBe(404);
  }
  await stranger.close();
});
