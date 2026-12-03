import { expect, test } from "@playwright/test"

test("the layer workshop dismisses a nested popover before its inspector", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 812 })
  await page.goto("./examples/workshop-layer/")

  const opener = page.getByRole("button", { name: "Inspect report" })
  const inspector = page.getByRole("dialog", { name: "Report details" })
  const access = page.getByRole("button", { name: "View access" })
  const popover = page.getByRole("dialog", { name: "Access level" })
  await expect(page.locator("#file-inspector")).toHaveAttribute("data-ui-connected", "")

  await opener.press("Enter")
  await expect(inspector).toBeFocused()
  await expect(inspector).not.toHaveAttribute("data-docked")
  await expect(inspector).toHaveAttribute("data-side", "bottom")
  await page.keyboard.press("Tab")
  await expect(access).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(popover).toBeVisible()
  await expect(popover).toHaveAttribute("data-presentation", "popover")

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

test.describe("touch presentation", () => {
  test.use({ hasTouch: true, viewport: { width: 900, height: 700 } })

  test("the inspector and access popup choose their presentation each time they open", async ({
    page,
  }) => {
    await page.goto("./examples/workshop-layer/")
    await expect(page.locator("#file-inspector")).toHaveAttribute("data-ui-connected", "")
    const opener = page.getByRole("button", { name: "Inspect report" })
    const panel = page.getByRole("dialog", { name: "Report details" })
    const access = page.getByRole("button", { name: "View access" })
    const details = page.getByRole("dialog", { name: "Access level" })
    await opener.click()
    await expect(panel).toHaveAttribute("data-side", "bottom")
    await access.click()
    await expect(details).toHaveAttribute("data-presentation", "popover")
    await details.getByRole("button", { name: "Done" }).click()
    await panel.getByRole("button", { name: "Close inspector" }).click()

    await page.setViewportSize({ width: 390, height: 700 })
    await opener.click()
    await expect(panel).toHaveAttribute("data-docked", "")
    await expect(panel).not.toHaveAttribute("data-side")
    await expect(panel).not.toHaveAttribute("data-align")
    const box = (await panel.boundingBox())!
    expect(box.y + box.height).toBeCloseTo(700, 0)
    await access.click()
    await expect(details).toHaveAttribute("data-presentation", "sheet")
    const done = details.getByRole("button", { name: "Done" })
    await expect(done).toBeInViewport({ ratio: 1 })
    await done.click()
    await expect(details).toBeHidden()
    await expect(panel).toBeVisible()
    await panel.getByRole("button", { name: "Close inspector" }).click()
    await expect(opener).toBeFocused()
  })
})
