import { expect, test } from "./test";

const website = "http://localhost:3000";
const baguio = `${website}/?place=1430300000&budget=50000`;

test("the sitemap lists live homes and cities with homes", async ({
  request,
}) => {
  const reply = await request.get(`${website}/sitemap.xml`);
  const addresses = [...(await reply.text()).matchAll(/<loc>(.+?)<\/loc>/g)]
    .map(([, address]) => address?.replaceAll("&amp;", "&"))
    .filter((address) => address !== undefined);

  expect(addresses).toContain(`${website}/`);
  expect(addresses).toContain(baguio);
  expect(addresses).toContain(
    `${website}/homes/00000000-0000-4000-8000-000000000101`,
  );
  expect(new Set(addresses).size).toBe(addresses.length);
});

test("robots.txt names the sitemap and the private pages", async ({
  request,
}) => {
  const reply = await request.get(`${website}/robots.txt`);
  const lines = (await reply.text()).split("\n");

  expect(lines).toEqual(
    expect.arrayContaining([
      "User-Agent: *",
      "Disallow: /account",
      "Disallow: /saved",
      "Disallow: /landlord",
      `Sitemap: ${website}/sitemap.xml`,
    ]),
  );
});

for (const [search, title, address] of [
  ["", "Homes for rent in the Philippines", website],
  ["?pets=1", "Homes for rent in the Philippines", website],
  ["?place=9999999999", "Homes for rent in the Philippines", website],
  ["?place=1430300000&pets=1", "Homes for rent in Baguio, Benguet", baguio],
] as const) {
  test(`search engines see the title and address of /${search}`, async ({
    page,
  }) => {
    await page.goto(`${website}/${search}`);

    await expect(page).toHaveTitle(`${title} | upatayo`);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      address,
    );
  });
}

test("the page of a city shows homes at any budget", async ({ page }) => {
  await page.goto(baguio);

  await expect(
    page.getByRole("heading", { level: 1, name: "Homes at any budget" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Camp 7, Baguio" }),
  ).toBeVisible();
});
