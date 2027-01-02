import type { Browser } from "@playwright/test";
import { expect, test } from "./test";

const website = "http://localhost:3000";
const adminSite = "http://localhost:3001";

for (const address of [website, adminSite]) {
  test(`${address} sends the security headers`, async ({ request }) => {
    const reply = await request.get(address);

    expect(reply.headers()).toMatchObject({
      "cross-origin-opener-policy": "same-origin",
      "permissions-policy": "camera=(), geolocation=(), microphone=()",
      "referrer-policy": "strict-origin-when-cross-origin",
      "strict-transport-security": "max-age=63072000; includeSubDomains",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
    expect(reply.headers()).not.toHaveProperty("x-powered-by");
  });

  test(`${address} blocks code hidden in a picture`, async ({ browser }) => {
    const { page, blocked } = await openWith(
      browser,
      address,
      `<img src="/nowhere" onerror="document.title = 'attacked'">`,
    );

    await expect.poll(blocked).toContain("script-src-attr");
    await expect(page).not.toHaveTitle("attacked");
  });

  test(`${address} blocks scripts from other websites`, async ({ browser }) => {
    const { blocked } = await openWith(
      browser,
      address,
      `<script src="https://attacker.invalid/script.js"></script>`,
    );

    await expect.poll(blocked).toContain("https://attacker.invalid/script.js");
  });

  test(`${address} blocks forms that send to other websites`, async ({
    browser,
  }) => {
    const { page, blocked } = await openWith(browser, address);
    await page.evaluate(() => {
      const form = document.createElement("form");
      form.action = "https://attacker.invalid";
      document.body.append(form);
      form.submit();
    });

    await expect.poll(blocked).toContain("form-action");
  });
}

test("the admin site blocks scripts hidden in the page", async ({
  browser,
}) => {
  const { page, blocked } = await openWith(
    browser,
    adminSite,
    `<script>document.title = "attacked"</script>`,
  );

  await expect.poll(blocked).toContain("inline script");
  await expect(page).not.toHaveTitle("attacked");
});

test("the admin site makes a new code for every page", async ({ request }) => {
  const codes = await Promise.all(
    [1, 2].map(async () => {
      const reply = await request.get(adminSite);
      const policy = reply.headers()["content-security-policy"];
      return policy?.match(/'nonce-([^']{36})'/)?.[1];
    }),
  );

  expect(codes[0]).toBeDefined();
  expect(codes[0]).not.toBe(codes[1]);
});

async function openWith(browser: Browser, address: string, attack = "") {
  const page = await browser.newPage();
  const messages: string[] = [];
  page.on("console", (message) => messages.push(message.text()));
  await page.route(`${address}/`, async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace("</body>", `${attack}</body>`);
    await route.fulfill({ response, body });
  });
  await page.goto(address);

  const blocked = () =>
    messages
      .filter((text) => text.includes("Content Security Policy"))
      .join("\n");
  return { page, blocked };
}
