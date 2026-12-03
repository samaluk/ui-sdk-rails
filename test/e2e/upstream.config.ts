import { defineConfig, type PlaywrightTestConfig } from "@playwright/test"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import exclusions from "./upstream-exclusions"

const testStage = process.env.UI_SDK_STAGED_TESTS
if (!testStage) throw new Error("Run this config through bin/test-upstream")
const { specsThatSkip } = await import(
  pathToFileURL(join(testStage, "tests/fixture-files.ts")).href
)

const root = fileURLToPath(new URL("../..", import.meta.url))
const port = Number(process.env.PLAYGROUND_PORT ?? "5300")
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PLAYGROUND_PORT must be a valid TCP port")
}

const externalBaseURL = process.env.UI_SDK_BASE_URL
const baseURL = externalBaseURL ?? `http://127.0.0.1:${port}`
const ignored = Object.keys(exclusions).map((file) => `**/${file}`)
if (!process.env.UI_SDK_REFERENCE_URL) ignored.push("**/agent.rules.spec.ts")

const ssr = "**/*.ssr.spec.ts"
const leaks = "**/leaks.spec.ts"
const agentRules = "**/agent.rules.spec.ts"
const kitchenSinks = "**/*.kitchen-sink.spec.ts"
const counts = "**/*.counts.spec.ts"

// From the pinned tests/playwright.config.ts. Only the listed components
// have popup content put into a supplied portal or presented as a sheet.
const portal = [
  "alignment",
  "autocomplete",
  "combobox",
  "command",
  "date-picker",
  "dialog",
  "drawer",
  "hover-card",
  "list",
  "menu",
  "menubar",
  "navigation-menu",
  "popover",
  "popup",
  "presentation",
  "select",
  "toast",
  "token-input",
  "tooltip",
  "trigger-menu",
].map((component) => `**/${component}.*spec.ts`)

const sheet = ["menu", "popover", "dialog", "select", "combobox", "autocomplete"].map(
  (component) => `**/${component}.spec.ts`,
)

const browsers = ["chromium", "firefox", "webkit"] as const
const selected = process.env.BROWSERS?.split(",") ?? browsers
for (const browser of selected) {
  if (!browsers.some((supported) => supported === browser)) {
    throw new Error(`Unknown browser in BROWSERS: ${browser}`)
  }
}

const referencePort = process.env.UI_SDK_MANAGED_REFERENCE_PORT
if (
  referencePort &&
  (!/^\d{1,5}$/.test(referencePort) || Number(referencePort) > 65535 || Number(referencePort) < 1)
) {
  throw new Error("UI_SDK_REFERENCE_PORT must be a valid TCP port")
}

const webServers: Extract<PlaywrightTestConfig["webServer"], unknown[]> = []
if (!externalBaseURL) {
  webServers.push({
    name: "Rails",
    command: `npm run build:playground && bundle exec ruby test/dummy/bin/rails server -b 127.0.0.1 -p ${port}`,
    cwd: root,
    env: { PIDFILE: join(testStage, "rails.pid") },
    url: baseURL,
    reuseExistingServer: false,
  })
}
if (referencePort && selected.includes("chromium")) {
  webServers.push({
    name: "Upstream React",
    command: `node ../../node_modules/vite/bin/vite.js --host 127.0.0.1 --strictPort --port ${referencePort}`,
    cwd: join(root, "vendor/ui", "apps/playground"),
    url: `http://127.0.0.1:${referencePort}`,
    reuseExistingServer: false,
  })
}

type Options = {
  framework: string
  fixtureOptions: Record<string, string>
  playground: boolean
}

const extraChromiumProjects = [
  {
    name: "rails-ssr",
    use: { browserName: "chromium" as const, framework: "rails-ssr" },
    testMatch: [ssr, "**/presentation.spec.ts"],
    testIgnore: ignored,
  },
  {
    name: "rails-data",
    use: { browserName: "chromium" as const, framework: "rails-data", playground: true },
    testIgnore: [...ignored, agentRules, ...specsThatSkip("rails-data")],
  },
  {
    name: "rails-portal",
    use: {
      browserName: "chromium" as const,
      framework: "rails",
      fixtureOptions: { container: "portal-root" },
    },
    testMatch: portal,
    testIgnore: [...ignored, ssr, kitchenSinks, counts],
  },
  {
    name: "rails-sheet",
    use: {
      browserName: "chromium" as const,
      framework: "rails",
      fixtureOptions: { presentation: "sheet" },
    },
    testMatch: sheet,
    testIgnore: ignored,
  },
]

export default defineConfig<Options>({
  testDir: `${testStage}/tests/specs`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [[process.env.CI ? "dot" : "list"], ["./upstream-reporter.ts"]],
  outputDir: process.env.UI_SDK_RESULTS_DIR ?? `results/upstream-${port}`,
  use: {
    baseURL,
    // DOM snapshots read attributes counted by the upstream performance tests.
    // Capture failure screenshots after the test so there is no live screencast.
    trace: { mode: "retain-on-failure", snapshots: false, screenshots: false },
    screenshot: "only-on-failure",
  },
  projects: [
    ...browsers
      .filter((browser) => selected.includes(browser))
      .map((browserName) => ({
        name: `rails-${browserName}`,
        // Each WebKit shard gets its own runner. Two WebKit workers can take
        // longer to deliver a pointer gesture than the exit transition it tests.
        workers: process.env.CI && browserName === "webkit" ? 1 : undefined,
        use: { browserName, framework: "rails" },
        testIgnore: [...ignored, ssr, ...(browserName === "chromium" ? [] : [leaks, agentRules])],
      })),
    ...(selected.includes("chromium") ? extraChromiumProjects : []),
  ],
  webServer: webServers,
})
