import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { pages } from "../content.mjs"
import { examples } from "../examples.mjs"

test("the landing page links to docs and runs a Rails preview", async ({ page }) => {
  await page.goto("./")
  await expect(
    page.getByRole("heading", { level: 1, name: "Accessible UI, native to Rails." }),
  ).toBeVisible()
  const preview = page.frameLocator('iframe[title="Tabs live preview"]')
  await expect(preview.locator("[data-ui-connected]").first()).toBeAttached()
  await preview.getByRole("tab", { name: "General" }).press("ArrowRight")
  await expect(preview.getByRole("tab", { name: "Notifications" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  await page.getByRole("link", { name: "Read the docs" }).click()
  await expect(page).toHaveURL(/\/docs\/getting-started\/$/)
  await expect(page.getByRole("heading", { name: "Quickstart", level: 1 })).toBeVisible()
})

test("the static distribution includes the license and upstream notice", async ({ request }) => {
  const license = await request.get("licenses/LICENSE.txt")
  expect(license.ok()).toBeTruthy()
  expect(await license.text()).toContain("Version 2.0, January 2004")
  const notice = await request.get("licenses/NOTICE.txt")
  expect(notice.ok()).toBeTruthy()
  expect(await notice.text()).toContain("Vercel UI SDK source revision")
})

test("the examples have copyable source and a keyboard-searchable reference", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("./examples/")
  const switchExample = page.getByRole("region", { name: "Switch", exact: true })
  await switchExample.getByRole("button", { name: "View code" }).click()
  await expect(switchExample.locator("code")).toContainText("UI::SwitchComponent")
  await switchExample.getByRole("button", { name: "Copy", exact: true }).click()
  await expect(switchExample.getByRole("button", { name: "Copied", exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("UI::SwitchComponent")
  await page.keyboard.press("/")
  const search = page.getByRole("dialog", { name: "Search Rails docs" })
  const query = search.getByRole("searchbox")
  await expect(query).toBeFocused()
  await query.fill("Combobox")
  await expect(search.getByRole("link").first()).toHaveAttribute(
    "href",
    /\/docs\/components\/combobox\/$/,
  )
  await query.press("Enter")
  await expect(page).toHaveURL(/\/docs\/components\/combobox\/$/)
})

test("documentation and agent entry points are readable without JavaScript", async ({
  browser,
  request,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
  })
  const page = await context.newPage()
  await page.goto(new URL("docs/getting-started/", baseURL).href)
  await expect(page.getByRole("heading", { level: 1, name: "Quickstart" })).toBeVisible()
  await page.getByText("Documentation menu", { exact: true }).click()
  await page.getByRole("link", { name: "Installation", exact: true }).first().click()
  await expect(page.getByRole("heading", { level: 1, name: "Installation" })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  for (const file of ["llms.txt", "llms-full.txt", ...pages.map(({ slug }) => `docs/${slug}.md`)]) {
    const response = await request.get(file)
    expect(response.ok(), file).toBeTruthy()
    expect(await response.text(), file).toMatch(/^# /)
  }
  for (const { slug } of pages) expect((await request.get(`docs/${slug}/`)).ok(), slug).toBeTruthy()
  await context.close()
})

test("reference tables keep headings and code tokens intact at desktop and mobile widths", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(new URL("docs/inputs/", baseURL).href)
      const table = page.getByRole("region", { name: "Table: ViewComponent, Options, Parts" })
      await expect(table.getByRole("columnheader", { name: "ViewComponent" })).toBeVisible()
      const layout = await table.evaluate((region) => {
        const range = document.createRange()
        const fragments = [...region.querySelectorAll("th, td code")].map((token) => {
          range.selectNodeContents(token)
          return range.getClientRects().length
        })
        return {
          widestToken: Math.max(...fragments),
          needsScroll: region.scrollWidth > region.clientWidth,
          pageWidth: document.documentElement.scrollWidth,
        }
      })
      expect(layout.widestToken).toBe(1)
      expect(layout.pageWidth).toBeLessThanOrEqual(width)
      expect(layout.needsScroll).toBe(width === 375)
      if (layout.needsScroll) {
        await table.focus()
        await table.press("ArrowRight")
        await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
      }
    }
  } finally {
    await context.close()
  }
})

for (const [group, entries] of Map.groupBy(examples, ({ group }) => group)) {
  test(`${group} previews are linked from the reference and connect from the static export`, async ({
    page,
    request,
  }) => {
    const reference = await request.get(`docs/${group}/`)
    expect(reference.ok()).toBeTruthy()
    const document = await reference.text()
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.setViewportSize({ width: 375, height: 800 })
    for (const { id, title } of entries) {
      expect(document, title).toContain(`href="#example-${id}"`)
      expect(document, title).toContain(`id="example-${id}"`)
      expect((await page.goto(`./examples/${id}/`))?.ok(), title).toBeTruthy()
      if (id === "preferences") {
        await page.getByLabel("List spacing").selectOption("compact")
        await expect(page.locator("#docs-preferences")).toHaveAttribute("data-density", "compact")
      } else if (id === "overlay-host") {
        await page.getByRole("button", { name: "Archive draft" }).click()
        await expect(page.getByRole("alertdialog")).toBeVisible()
      } else {
        await expect(page.locator("[data-ui-connected]").first(), title).toBeAttached()
        if (id === "image-cropper") {
          await expect(page.getByRole("button", { name: "Rotate" })).toBeEnabled()
        }
      }
      expect(errors, title).toEqual([])
    }
  })
}

const interactions: Record<string, (page: Page) => Promise<void>> = {
  async tabs(page) {
    await page.getByRole("tab", { name: "General" }).press("ArrowRight")
    await expect(page.getByRole("tabpanel", { name: "Notifications" })).toContainText(
      "Choose which updates",
    )
  },
  async switch(page) {
    const toggle = page.getByRole("switch", { name: "Email updates" })
    await expect(toggle).toBeChecked()
    await toggle.press("Space")
    await expect(toggle).not.toBeChecked()
  },
  async accordion(page) {
    const trigger = page.getByRole("button", { name: "Can I return it?" })
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("You have 30 days to return unused items.")).toBeVisible()
  },
  async dialog(page) {
    const trigger = page.getByRole("button", { name: "Edit sharing" })
    await trigger.click()
    const dialog = page.getByRole("dialog", { name: "Sharing settings" })
    await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  },
  async combobox(page) {
    const combo = page.getByRole("combobox", { name: "City" })
    await combo.fill("sant")
    await expect(page.getByRole("option", { name: "Santiago" })).toBeVisible()
    await combo.press("Enter")
    await expect(combo).toHaveValue("Santiago")
  },
  async slider(page) {
    const slider = page.getByRole("slider", { name: "Volume" })
    await expect(slider).toHaveValue("35")
    await slider.press("ArrowRight")
    await expect(slider).toHaveValue("40")
    await expect(page.locator("output")).toHaveText("40")
  },
}

for (const [id, interact] of Object.entries(interactions)) {
  test(`${id} runs from the static export at a narrow viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 300 })
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.goto(`./examples/${id}/`)
    await expect(page.locator("[data-ui-connected]").first()).toBeAttached()
    await interact(page)
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id }) => id)).toEqual([])
    expect(errors).toEqual([])
  })
}

test("the landing page has accessible page controls", async ({ page }) => {
  await page.goto("./")
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
})
