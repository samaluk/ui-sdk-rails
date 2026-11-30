import { defineConfig } from "@playwright/test"
import { fileURLToPath } from "node:url"

const browsers = ["chromium", "firefox", "webkit"] as const
const selected = process.env.BROWSERS?.split(",") ?? browsers
for (const browser of selected) {
  if (!browsers.some((supported) => supported === browser)) {
    throw new Error(`Unknown browser in BROWSERS: ${browser}`)
  }
}
const port = Number(process.env.RAILS_E2E_PORT ?? "5301")
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("RAILS_E2E_PORT must be a valid TCP port")
}
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: "./rails",
  outputDir: "./results/rails",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  use: { baseURL, trace: "retain-on-failure" },
  projects: browsers
    .filter((name) => selected.includes(name))
    .map((browserName) => ({ name: browserName, use: { browserName } })),
  webServer: {
    command: `npm run build:playground && bundle exec ruby test/dummy/bin/rails server -b 127.0.0.1 -p ${port} -P tmp/pids/server-${port}.pid`,
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    url: baseURL,
    reuseExistingServer: false,
  },
})
