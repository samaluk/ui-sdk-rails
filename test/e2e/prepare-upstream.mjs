import { execFileSync } from "node:child_process"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const [upstream, destination] = process.argv.slice(2)
if (!upstream || !destination) {
  throw new Error("Usage: prepare-upstream.mjs UPSTREAM DESTINATION")
}

const archive = execFileSync(
  "git",
  [
    "-C",
    upstream,
    "archive",
    "HEAD",
    "tests/fixture-files.ts",
    "tests/fixtures.ts",
    "tests/fixtures",
    "tests/perf",
    "tests/specs",
    "apps/playground/src/fixtures",
    "packages/core/src/web.css",
  ],
  { maxBuffer: 64 * 1024 * 1024 },
)
execFileSync("tar", ["-xf", "-", "-C", destination], { input: archive })
writeFileSync(join(destination, "package.json"), '{"type":"module"}\n')

// Presentation specs ask upstream's hasFixture directly. Describe the Rails
// fixture contract using the same discovery mechanism as upstream. A marker
// registers an expected fixture, even when Rails has yet to implement it.
const fixtureRoot = join(destination, "apps/playground/src/fixtures")
for (const entry of readdirSync(fixtureRoot, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const fixture = join(fixtureRoot, entry.name)
  writeFileSync(join(fixture, "rails.ts"), "")
  writeFileSync(join(fixture, "rails-ssr.ts"), "")
  if (readdirSync(fixture).some((file) => /-data\.tsx?$/.test(file))) {
    writeFileSync(join(fixture, "rails-data.ts"), "")
  }
}

const specs = join(destination, "tests/specs")
// Review new render-callback skips before extending them to Rails.
const expectedDataAttributeSkips = 39
let dataAttributeSkips = 0
const compositionGate = '!["react", "vue", "web"].includes(framework)'
for (const file of readdirSync(specs)) {
  if (!file.endsWith(".spec.ts")) continue
  const path = join(specs, file)
  const source = readFileSync(path, "utf8")

  let patched = source
  if (file.endsWith(".kitchen-sink.spec.ts")) {
    if (!source.includes(compositionGate)) {
      throw new Error(`Review the upstream composition guard in ${file}.`)
    }
    patched = patched.replaceAll(
      compositionGate,
      '!["react", "vue", "web", "rails"].includes(framework)',
    )
    // Upstream uses this fixture marker on its external control buttons.
    // In Rails the same attribute also names the Stimulus controller.
    patched = patched.replaceAll(
      "[data-controller]",
      "[data-controller]:not([data-ui-primitive-value])",
    )
  }

  // These guards describe tests of client-side render and class callbacks.
  // Rails exposes live state as data attributes, as in the web adapter.
  patched = patched.replace(
    /framework\.startsWith\("web"\),\n(\s+)"Web components style (state through attributes|drag state with data attributes)\."/g,
    (_match, indent) => {
      dataAttributeSkips++
      return `framework.startsWith("web") || framework.startsWith("rails"),\n${indent}"Web Components and Rails expose live state through data attributes."`
    },
  )
  if (file === "menu.render.spec.ts") {
    const before = 'framework.startsWith("web"),\n      "Web components have no render functions."'
    if (patched.split(before).length !== 2) {
      throw new Error(`Review the upstream conformance integration in ${path}.`)
    }
    patched = patched.replace(
      before,
      'framework.startsWith("web") || framework.startsWith("rails"),\n      "Web Components and Rails have no client-side render functions to count."',
    )
  }
  if (patched !== source) writeFileSync(path, patched)
}
if (dataAttributeSkips !== expectedDataAttributeSkips) {
  throw new Error(
    `Expected ${expectedDataAttributeSkips} upstream data-attribute skips, found ${dataAttributeSkips}. Review each new skip before extending it to Rails.`,
  )
}

// Core popup tests designate React only to avoid running the same checks
// repeated across upstream adapters.
replaceExactly(
  join(specs, "popup.spec.ts"),
  'test.skip(framework !== "react", "Framework independent.")',
  'test.skip(!["react", "rails"].includes(framework), "Framework independent.")',
)
replaceExactly(
  join(specs, "position.spec.ts"),
  'browserName === "chromium" && framework !== "react",',
  'browserName === "chromium" && !["react", "rails"].includes(framework),',
)

for (const fixture of ["autocomplete", "combobox"]) {
  replaceExactly(
    join(specs, `${fixture}.items.spec.ts`),
    '!framework.startsWith("react"),\n      "The ?late fixture is React only."',
    '!framework.startsWith("react") && !framework.startsWith("rails"),\n      "The ?late fixture is available in React and Rails."',
  )
}

// The Rails data fixture re-applies the controlled radio value when its menu
// reports a value change.
replaceExactly(
  join(specs, "menu.cases.spec.ts"),
  'framework.endsWith("-data"),\n        "Data menus report no radio changes yet."',
  'framework.endsWith("-data") && framework !== "rails-data",\n        "Other data-menu fixtures do not handle radio value changes."',
)

// Rails provides the controlled composition fixture through the public open
// option and its change event. The data fixture renders a different menu.
replaceExactly(
  join(specs, "menu.cases.spec.ts"),
  '      !["react", "vue", "svelte"].includes(framework.split("-")[0]) ||\n        framework.includes("data")',
  '      !["react", "vue", "svelte", "rails"].includes(framework.split("-")[0]) ||\n        framework.includes("data"),\n      "Requires the controlled menu composition fixture."',
)

replaceExactly(
  join(specs, "select.ssr.spec.ts"),
  `!framework.startsWith("react"),\n    "React's fixture records the server markup."`,
  '!framework.startsWith("react") && !framework.startsWith("rails"),\n    "React and Rails fixtures record the server markup."',
)

replaceExactly(
  join(specs, "password-input.enhancements.spec.ts"),
  'test.skip(framework !== "web", "React and Vue pass autoComplete as a prop.")',
  'test.skip(framework !== "web" && !framework.startsWith("rails"), "Requires an adapter that binds the authored native input.")',
)

replaceExactly(
  join(specs, "select.kitchen-sink.spec.ts"),
  'process.platform === "linux" &&\n      framework !== "web",',
  'process.platform === "linux" &&\n      framework !== "web" &&\n      !framework.startsWith("rails"),',
)

replaceExactly(
  join(specs, "typed-before-hydration.ssr.spec.ts"),
  'framework !== "vue-ssr" && framework !== "svelte-ssr",\n    "Only for Vue and Svelte server-rendered fixtures."',
  '!["vue-ssr", "svelte-ssr", "rails-ssr"].includes(framework),\n    "Requires a fixture with manual hydration."',
)

replaceExactly(
  join(specs, "rows.counts.spec.ts"),
  "      // Svelte mounts 500 rows",
  '      test.skip(framework.startsWith("rails"), "The upstream row budgets specify element counts only for its own adapter markup, and Rails has no client-side renders to count.")\n' +
    "      // Svelte mounts 500 rows",
)

replaceExactly(
  join(specs, "combobox.counts.spec.ts"),
  'test.skip(framework === "web", "Web components have no renders to count.")',
  'test.skip(framework === "web" || framework.startsWith("rails"), "Web Components and Rails have no client-side renders to count.")',
)
replaceExactly(
  join(specs, "select.counts.spec.ts"),
  `framework === "web",\n        "Web components' options are in the markup from the start."`,
  'framework === "web" || framework.startsWith("rails"),\n        "Web Components and Rails can include hidden options in the initial markup."',
)
replaceExactly(
  join(specs, "dialog.spec.ts"),
  'const expected = framework.startsWith("web")',
  'const expected = framework.startsWith("web") || framework.startsWith("rails")',
)

// A keyboard command can outlast the fixture's 300 ms load in CI. Start
// the original loader after each spec verifies the in-flight token.
const tokenInputPath = join(specs, "token-input.spec.ts")
replaceExactly(
  tokenInputPath,
  'await open("token-input", { pending: "" })',
  'await open("token-input", { pending: "", "hold-pending": "" })',
)
replaceExactly(
  tokenInputPath,
  'await open("token-input", { pending: "", fail: "" })',
  'await open("token-input", { pending: "", fail: "", "hold-pending": "" })',
)
for (const [observed, settled] of [
  ['toHaveAttribute("data-pending", "")', 'not.toHaveAttribute("data-pending", "")'],
  ["toHaveCount(1)", "toHaveCount(0)"],
]) {
  const before = `await expect(chips(page)).${observed}`
  const after = `    await expect(chips(page)).${settled}`
  replaceExactly(
    tokenInputPath,
    `${before}\n${after}`,
    `${before}\n    await page.locator("#root").dispatchEvent("complete-token-selection")\n${after}`,
  )
}

// Server markup reaches the DOM before the deferred Rails controller can run.
// Observe enhancement from the end of parsing so server-created nodes do not
// look like an adapter inserting a panel during a client render.
const tabsPath = join(specs, "tabs.spec.ts")
const tabsSource = readFileSync(tabsPath, "utf8")
const firstTabRender =
  / {2}test\("without a default value, the first render already selects the first enabled tab", async \(\{[\s\S]+? {4}\)\.toEqual\(\[\]\)\n {2}\}\)/
const tabsTest = tabsSource.match(firstTabRender)?.[0]
if (!tabsTest) throw new Error("Review the first-render observer in tabs.spec.ts.")
const originalTabObserver = `      }).observe(document, {
        subtree: true,
        childList: true,
        attributeOldValue: true,
        attributeFilter: ["aria-selected", "hidden"],
      })
    })`
if (!tabsTest.includes(originalTabObserver)) {
  throw new Error("Review the first-render observer registration in tabs.spec.ts.")
}
replaceExactly(
  tabsPath,
  tabsTest,
  tabsTest
    .replace("    open,\n", "    open,\n    framework,\n")
    .replace("page.addInitScript(() => {", "page.addInitScript((serverRendered) => {")
    .replace("new MutationObserver(", "const observer = new MutationObserver(")
    .replace(
      originalTabObserver,
      `      })
      const observe = () => observer.observe(document, {
        subtree: true,
        childList: true,
        attributeOldValue: true,
        attributeFilter: ["aria-selected", "hidden"],
      })
      if (serverRendered && document.readyState === "loading") {
        document.addEventListener("readystatechange", observe, { once: true })
      } else {
        observe()
      }
    }, framework.startsWith("rails"))`,
    ),
)

// The four-step pointer gesture can outlast the 200ms exit that this test
// observes. Upstream uses slowTransitions for the same menu's entrance test.
const menuMotion = join(specs, "navigation-menu.enhancements.spec.ts")
replaceExactly(
  menuMotion,
  'import { expect, lastAction, test } from "../fixtures"',
  'import { expect, lastAction, slowTransitions, test } from "../fixtures"',
)
const settleEntrance = "await page.waitForFunction(() => document.getAnimations().length === 0)"
replaceExactly(menuMotion, settleEntrance, settleEntrance + "\n      await slowTransitions(page)")
replaceExactly(
  join(specs, "navigation-menu.spec.ts"),
  settleEntrance,
  settleEntrance +
    '\n    await page.addStyleTag({ content: ".nav-content[data-ending-style] { transition-duration: 1s !important }" })',
)

replaceExactly(
  join(specs, "drawer.counts.spec.ts"),
  "requestIdleCallback(resolve)",
  "requestIdleCallback(resolve, { timeout: 1000 })",
)

// A missing Rails fixture is a failed test. Report its exact URL and HTTP
// status immediately, before waiting for the normal upstream readiness checks.
replaceExactly(
  join(destination, "tests/fixtures.ts"),
  "      await page.goto(`/?${search}`)",
  '      const response = await page.goto(`/?${search}`, { waitUntil: "domcontentloaded" })\n' +
    "      expect(response?.ok(), `Fixture ${fixture} returned HTTP ${response?.status()} (${page.url()})`).toBe(true)",
)

if (process.env.UI_SDK_REFERENCE_URL) {
  // The independently served React example is the cross-adapter oracle.
  replaceExactly(
    join(specs, "agent.rules.spec.ts"),
    '        `/?${new URLSearchParams({ fixture, framework: "react", agent: "" })}`',
    '        new URL(`/?${new URLSearchParams({ fixture, framework: "react", agent: "" })}`, process.env.UI_SDK_REFERENCE_URL).href',
  )
}

function replaceExactly(path, before, after) {
  const source = readFileSync(path, "utf8")
  if (source.split(before).length !== 2) {
    throw new Error(`Review the upstream conformance integration in ${path}.`)
  }
  writeFileSync(path, source.replace(before, after))
}
