import { expect, test } from "@playwright/test"

type FixtureWindow = {
  dialog: {
    open(): Promise<{ reason: string }>
  }
  pendingDialog?: Promise<string>
}

test("removing a dialog owner resolves its controller and restores the page", async ({ page }) => {
  await page.goto("/?fixture=dialog&container=portal-root")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await page.evaluate(() => {
    const fixture = window as unknown as FixtureWindow
    fixture.pendingDialog = fixture.dialog.open().then((result) => result.reason)
  })
  await expect(
    page.locator("#portal-root").getByRole("dialog", { name: "Profile settings" }),
  ).toBeVisible()
  await page.locator('[data-ui-instance-id="dialog"]').evaluate((owner) => owner.remove())
  expect(await page.evaluate(() => (window as unknown as FixtureWindow).pendingDialog)).toBe(
    "unmount",
  )
  await expect(page.locator("#portal-root [data-slot=dialog-content]")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "After" })).toBeVisible()
})

test("closed popup parts remain addressable for server updates", async ({ page }) => {
  await page.goto("/?fixture=dialog")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const dialog = page.locator("#dialog-content")
  await expect(dialog).toBeHidden()
  await expect(dialog).toHaveCount(1)
  await page.evaluate(() => {
    const stream = document.createElement("turbo-stream")
    stream.setAttribute("action", "update")
    stream.setAttribute("target", "dialog-title")
    const template = document.createElement("template")
    template.content.append(document.createTextNode("Updated settings"))
    stream.append(template)
    document.body.append(stream)
  })
  await page.getByRole("button", { name: "Edit profile" }).click()
  await expect(page.getByRole("dialog", { name: "Updated settings" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(dialog).toHaveCount(1)
})

test("an open dialog has a name and description with JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  try {
    const page = await context.newPage()
    await page.goto("/?fixture=dialog&open")
    const dialog = page.getByRole("dialog", { name: "Profile settings" })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAccessibleDescription("Make changes to your profile.")
    await expect(page.locator("#alert-content")).toBeHidden()
  } finally {
    await context.close()
  }
})

test.describe("automatic popover presentation on touch screens", () => {
  test.use({ hasTouch: true, viewport: { width: 900, height: 800 } })

  test("reopening moves the top layer between the content and sheet viewport", async ({ page }) => {
    await page.goto("/?fixture=popover&presentation=auto")
    await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
    const trigger = page.getByRole("button", { name: "Profile", exact: true })
    const content = page.locator('[data-slot="popover-content"]')
    const viewport = page.locator('[data-slot="popover-viewport"]')

    await trigger.click()
    await expect(content).toBeVisible()
    await expect(content).toHaveJSProperty("popover", "manual")
    await content.getByRole("button", { name: "Close" }).click()
    await expect(content).toBeHidden()

    await page.setViewportSize({ width: 390, height: 700 })
    await trigger.click()
    await expect(viewport.locator(":scope:popover-open")).toBeVisible()
    await expect(content).toHaveAttribute("data-presentation", "sheet")
    await expect(content).not.toHaveAttribute("popover", "manual")
    await expect(content).toBeVisible()
    await content.getByRole("button", { name: "Close" }).click()
    await expect(content).toBeHidden()

    await page.setViewportSize({ width: 900, height: 800 })
    await trigger.click()
    await expect(content.locator(":scope:popover-open")).toBeVisible()
    await expect(content).not.toHaveAttribute("data-presentation", "sheet")
  })
})
