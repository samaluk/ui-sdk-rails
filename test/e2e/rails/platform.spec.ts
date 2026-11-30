import { expect, test } from "@playwright/test"

test("a server-rendered preference scope restores the saved selection", async ({ page }) => {
  await page.goto("/?fixture=preferences")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const scope = page.locator("#density")
  const picker = page.getByLabel("Density")
  await expect(scope).toHaveAttribute("data-density", "comfortable")
  await picker.selectOption("compact")
  await expect(scope).toHaveAttribute("data-density", "compact")
  await page.reload()
  await expect(scope).toHaveAttribute("data-density", "compact")
  await expect(picker).toHaveValue("compact")
})
