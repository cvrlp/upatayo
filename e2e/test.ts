import { test as base, expect } from "@playwright/test";

export { expect };

export const test = base.extend<{ nothingBlocked: undefined }>({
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
});
