import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import workshops from "../workshops/drag.mjs"

async function open(page: Page, example: string) {
  await page.goto(`./examples/workshop-${example}/`)
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
}

test("release documents support keyboard range selection and lasso selection", async ({ page }) => {
  await open(page, "selection")
  const first = page.getByRole("button", { name: "Release plan" })
  const last = page.getByRole("button", { name: "Risk review" })
  await first.press("Space")
  await last.press("Shift+Enter")
  await expect(page.locator("output")).toHaveText("4 selected")

  const surface = page.getByRole("group", { name: "Release documents" })
  const box = (await surface.boundingBox())!
  const target = (await first.boundingBox())!
  await page.mouse.move(box.x + 5, box.y + 5)
  await page.mouse.down()
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(page.locator("output")).toHaveText("1 selected")
  await expect(first).toHaveAttribute("aria-pressed", "true")
})

test("budget cells use one tab stop and grow their range from the keyboard", async ({ page }) => {
  await open(page, "cell-range")
  const grid = page.getByRole("grid", { name: "Workshop budget" })
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  const paint = grid.getByRole("gridcell", { name: "Paint" })
  await paint.press("Shift+ArrowRight")
  await expect(grid.getByRole("gridcell", { selected: true })).toHaveText(["Paint", "£16"])
  await paint.press("Escape")
  await expect(grid.getByRole("gridcell", { selected: true })).toHaveCount(0)
  await paint.press("ArrowDown")
  await expect(grid.getByRole("gridcell", { name: "Paper" })).toBeFocused()
})

test("a checklist item can be dropped and an outline move can be canceled", async ({ page }) => {
  await open(page, "reorder")
  const queue = page.getByRole("list", { name: "Release checklist" })
  const first = queue.getByRole("button", { name: "Check release copy" })
  await first.press("Space")
  await first.press("ArrowDown")
  await first.press("Space")
  await expect(queue.getByRole("listitem").first()).toHaveText("Update release notes")
  await expect(first).toBeFocused()

  await open(page, "tree-reorder")
  const rows = page.getByRole("list", { name: "Project outline" }).getByRole("listitem")
  const planning = page.getByRole("button", { name: /Planning/ })
  await planning.press("Space")
  await planning.press("End")
  await expect(rows.first()).toContainText("Delivery")
  await planning.press("Escape")
  await expect(rows.first()).toContainText("Planning")
})

test("a card can move between lists without losing keyboard focus", async ({ page }) => {
  await open(page, "transfer")
  const card = page.getByRole("button", { name: "Search filters" })
  await card.press("Space")
  await card.press("ArrowRight")
  await card.press("Enter")
  await expect(
    page.getByRole("list", { name: "In review" }).getByRole("button", { name: "Search filters" }),
  ).toBeFocused()
  await expect(page.getByRole("list", { name: "Planned" }).getByRole("listitem")).toHaveCount(1)
})

test("a bookmark drag shows a preview, scrolls, and commits the drop", async ({ page }) => {
  await open(page, "pointer-drag")
  const chapter = page.getByRole("button", { name: "Chapter 2", exact: true })
  await chapter.press("Enter")
  await expect(page.locator("output")).toHaveText("Bookmark at chapter 2")

  const marker = page.locator(".workshop-bookmark")
  const list = page.getByRole("list", { name: "Chapters" })
  const from = (await marker.boundingBox())!
  const to = (await list.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 8, { steps: 6 })
  await expect(marker).toHaveCount(2)
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(80)
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2)
  const destination = page.getByRole("button", { name: "Chapter 5", exact: true })
  await destination.scrollIntoViewIfNeeded()
  const drop = (await destination.boundingBox())!
  await page.mouse.move(drop.x + drop.width / 2, drop.y + drop.height / 2)
  await page.mouse.up()
  await expect(marker).toHaveCount(1)
  await expect(marker).toHaveText("Bookmark at chapter 5")
})

test("the six selection and drag workshops fit mobile and pass axe", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 })
  for (const { id } of workshops) {
    await open(page, id.slice("workshop-".length))
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(
      320,
    )
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(
      violations.map(({ id }) => id),
      id,
    ).toEqual([])
  }
})
