import { expect, test } from "@playwright/test"
import { JSDOM } from "jsdom"
import { behaviorPages } from "../learning-paths.mjs"

test("the documentation index leads to a nested behavior and its section links", async ({
  page,
}) => {
  await page.goto("./docs/")
  await page
    .getByRole("link", { name: /^Behavior reference/ })
    .first()
    .click()
  await expect(page.getByRole("heading", { name: "Behavior reference", exact: true })).toBeVisible()
  await page.getByRole("main").getByRole("link", { name: "createMove", exact: true }).click()
  await expect(page.getByRole("heading", { name: "createMove", level: 1 })).toBeVisible()
  const sidebar = page.getByRole("navigation", { name: "Documentation", exact: true })
  await expect(sidebar.getByRole("link", { name: "createMove", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  )
  const section = page.getByRole("navigation", { name: "On this page" }).getByRole("link", {
    name: "Wire the primitive",
  })
  await section.click()
  await expect(page).toHaveURL(/\/docs\/core\/behaviors\/create-move\/#wire-the-primitive$/)
  await page.reload()
  await expect(page.locator(":target")).toHaveText("Wire the primitive")
})

test("each behavior reference publishes a preview, source, and Markdown", async ({ request }) => {
  for (const { slug, title } of behaviorPages) {
    const response = await request.get(`docs/${slug}/`)
    expect(response.ok(), slug).toBeTruthy()
    const { window } = new JSDOM(await response.text())
    try {
      const preview = window.document.querySelector("main iframe")
      expect(preview?.getAttribute("src"), `${slug} preview`).toMatch(/\/examples\/[^/]+\/$/)
      expect(
        window.document.querySelector("main [data-panel=source] pre code")?.textContent?.trim(),
        `${slug} source`,
      ).toBeTruthy()
      const markdown = window.document.querySelector('main a[href$=".md"]')?.getAttribute("href")
      expect(markdown, `${slug} Markdown link`).toBeTruthy()
      const markdownResponse = await request.get(markdown!)
      expect(markdownResponse.ok(), slug).toBeTruthy()
      expect((await markdownResponse.text()).split("\n")[0]).toBe(`# ${title}`)
    } finally {
      window.close()
    }
  }
})

test("reset restores the embedded example without navigating the docs page", async ({ page }) => {
  await page.goto("./docs/components/tabs/")
  const example = page.getByRole("region", { name: "Tabs", exact: true })
  const preview = example.frameLocator('iframe[title="Tabs live preview"]')
  const general = preview.getByRole("tab", { name: "General" })
  const notifications = preview.getByRole("tab", { name: "Notifications" })
  await expect(preview.locator("[data-ui-connected]").first()).toBeAttached()
  await general.press("ArrowRight")
  await expect(notifications).toHaveAttribute("aria-selected", "true")
  await example.getByRole("button", { name: "Reset Tabs preview" }).click()
  await expect(general).toHaveAttribute("aria-selected", "true")
  await expect(notifications).toHaveAttribute("aria-selected", "false")
  await expect(page).toHaveURL(/\/docs\/components\/tabs\/$/)
})
