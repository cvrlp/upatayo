import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig } from "@playwright/test";

const isCI = Boolean(process.env.CI);
const liveHomes = ["live-home.spec.ts", "home-review.spec.ts"];
const gradlew = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew";

export default defineConfig({
  forbidOnly: isCI,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { actionTimeout: 10_000, trace: "retain-on-failure" },
  projects: [
    { name: "sample homes", testIgnore: liveHomes },
    {
      name: "live homes",
      testMatch: liveHomes,
      dependencies: ["sample homes"],
    },
  ],
  webServer: [
    {
      name: "backend",
      command: `${gradlew} bootRun`,
      cwd: "../backend",
      url: "http://localhost:8080/actuator/health/readiness",
      reuseExistingServer: !isCI,
      timeout: 300_000,
    },
    site("web", "http://localhost:3000"),
    site("admin", "http://localhost:3001"),
  ],
});

function site(name: string, url: string) {
  const cwd = `../apps/${name}`;
  return {
    name,
    command: "pnpm start",
    cwd,
    url,
    env: parseEnv(
      readFileSync(new URL(`${cwd}/.env.example`, import.meta.url), "utf8"),
    ) as Record<string, string>,
    reuseExistingServer: !isCI,
  };
}
