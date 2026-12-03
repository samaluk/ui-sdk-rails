import { expect, test } from "@playwright/test"

test("the Markdown indexes lead from Rails setup to a component's example", async ({ request }) => {
  const entry = await request.get("llms.txt")
  expect(entry.ok()).toBeTruthy()
  const entryBody = await entry.text()
  expect(entryBody).toContain("/docs/llms.txt)")
  expect(entryBody).toContain("/docs/components/llms.txt)")

  const adapter = await request.get("docs/llms.txt")
  expect(adapter.ok()).toBeTruthy()
  expect(await adapter.text()).toContain("/docs/installation.md)")

  const components = await request.get("docs/components/llms.txt")
  expect(components.ok()).toBeTruthy()
  expect(await components.text()).toContain("/docs/components/tabs.md)")

  const tabs = await request.get("docs/components/tabs.md")
  expect(tabs.ok()).toBeTruthy()
  expect(await tabs.text()).toContain("UI::TabsComponent")
})

test("the setup prompt copies the selected Rails instructions", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto("./docs/agents/")
  const setup = page.getByRole("region", { name: "Rails setup prompt" })
  const prompt = setup.getByRole("textbox", { name: "Prompt" })
  await expect(prompt).toHaveValue(/existing Rails application[\s\S]+jsbundling-rails/)
  await setup.getByLabel("Rails project").selectOption("new")
  await setup.getByLabel("JavaScript setup").selectOption("importmap")
  await expect(prompt).toHaveValue(/Create a Rails application[\s\S]+importmap-rails/)
  await setup.getByRole("button", { name: "Copy prompt" }).click()
  await expect(setup.getByRole("status")).toHaveText("Prompt copied.")
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toBe(await prompt.inputValue())
  expect(copied).toContain("/docs/installation.md")
  expect(copied).toContain("arrow-key navigation")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test("the default setup prompt is available without scripting", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto(new URL("docs/agents/", baseURL).href)
    const setup = page.getByRole("region", { name: "Rails setup prompt" })
    await expect(setup.getByRole("textbox", { name: "Prompt" })).toHaveValue(/jsbundling-rails/)
    await expect(setup.getByRole("button", { name: "Copy prompt" })).toHaveCount(0)
  } finally {
    await context.close()
  }
})
