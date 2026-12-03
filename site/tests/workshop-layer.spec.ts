import { expect, test } from "@playwright/test"

test("the layer workshop dismisses a nested popover before its inspector", async ({ page }) => {
  await page.goto("./examples/workshop-layer/")

  const opener = page.getByRole("button", { name: "Inspect report" })
  const inspector = page.getByRole("dialog", { name: "Report details" })
  const access = page.getByRole("button", { name: "View access" })
  const popover = page.getByRole("dialog", { name: "Access level" })
  await expect(page.locator("#file-inspector")).toHaveAttribute("data-ui-connected", "")

  await opener.press("Enter")
  await expect(inspector).toBeFocused()
  await expect(inspector).toHaveAttribute("data-side", "bottom")
  await page.keyboard.press("Tab")
  await expect(access).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(popover).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(popover).toBeHidden()
  await expect(inspector).toBeVisible()
  await expect(access).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(inspector).toBeHidden()
  await expect(opener).toBeFocused()

  await opener.click()
  await access.click()
  await popover.getByRole("button", { name: "Done" }).click()
  await expect(popover).toBeHidden()
  await expect(inspector).toBeVisible()

  const outside = page.getByRole("button", { name: "Outside action" })
  await outside.click()
  await expect(inspector).toBeHidden()
  await expect(outside).toBeFocused()
})
