import { defineConfig } from "@playwright/test"
import { fileURLToPath } from "node:url"

const port = Number(process.env.SITE_PORT ?? 5360)
const path = new URL(process.env.SITE_URL ?? "https://samaluk.github.io/ui-sdk-rails/").pathname
const baseURL = process.env.SITE_TEST_URL ?? `http://127.0.0.1:${port}${path.replace(/\/$/, "")}/`

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  fullyParallel: true,
  outputDir: "../.build/site-test-results",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: process.env.SITE_TEST_URL
    ? undefined
    : {
        command: "npm run preview:site",
        cwd: fileURLToPath(new URL("../", import.meta.url)),
        url: baseURL,
      },
})
