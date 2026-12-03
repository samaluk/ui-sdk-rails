import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { workshops } from "../workshop-examples.mjs"

async function checkPage(page: Page, path: string) {
  await page.goto(path)
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width, `document width at ${path}`).toBeLessThanOrEqual(375)
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze()
  expect(
    violations.map(({ id, nodes }) => ({ id, elements: nodes.map(({ target }) => target) })),
  ).toEqual([])
}

test.use({ viewport: { width: 375, height: 812 } })

for (const { id } of workshops) {
  test(`${id} has accessible controls at phone width`, async ({ page }) => {
    await checkPage(page, `./examples/${id}/`)
  })
}

for (const path of [
  "docs/",
  "docs/components/combobox/",
  "docs/core/behaviors/create-stick-to-bottom/",
]) {
  test(`${path} is readable and accessible at phone width`, async ({ page }) => {
    await checkPage(page, `./${path}`)
  })
}
