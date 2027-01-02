import { test as base, expect } from "@playwright/test";

export { expect };

const emptyMap = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#eeeeee" },
    },
  ],
};

interface Automatic {
  nothingBlocked: undefined;
  mapService: undefined;
}

export const test = base.extend<Automatic>({
  nothingBlocked: [
    async ({ context }, use) => {
      const blocked: string[] = [];
      context.on("console", (message) => {
        const text = message.text();
        if (text.includes("Content Security Policy")) blocked.push(text);
      });

      await use(undefined);

      expect(blocked).toEqual([]);
    },
    { auto: true },
  ],
  mapService: [
    async ({ context }, use) => {
      await context.route("https://tiles.openfreemap.org/**", (route) =>
        route.fulfill({ json: emptyMap }),
      );
      await use(undefined);
    },
    { auto: true },
  ],
});
