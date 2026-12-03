import { expect, test } from "@playwright/test"

test("report checkboxes cascade and expose a native mixed state", async ({ page }) => {
  await page.goto("examples/workshop-tree-checks/")
  const folder = page.getByRole("checkbox", { name: "Monthly reports" })
  const march = page.getByRole("checkbox", { name: "March revenue" })
  const april = page.getByRole("checkbox", { name: "April revenue" })
  const summary = page.getByRole("checkbox", { name: "Annual summary" })

  await march.press("Space")
  await expect(folder).toHaveJSProperty("indeterminate", true)
  await expect(page.getByRole("status")).toHaveText("1 report selected.")

  await folder.press("Space")
  await expect(folder).toBeChecked()
  await expect(march).toBeChecked()
  await expect(april).toBeChecked()
  await expect(summary).not.toBeChecked()

  await folder.press("Space")
  await expect(march).not.toBeChecked()
  await expect(april).not.toBeChecked()
})

test("the message log follows growth, pauses for the reader, and jumps to the latest entry", async ({
  page,
}) => {
  await page.goto("examples/workshop-message-feed/")
  const log = page.getByRole("log", { name: "Deployment messages" })
  const append = page.getByRole("button", { name: "Add deploy message" })
  const jump = page.getByRole("button", { name: "Jump to latest" })
  const scrollTop = () => log.evaluate((element) => element.scrollTop)
  const bottomGap = () =>
    log.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop)

  await expect.poll(bottomGap).toBeLessThanOrEqual(1)
  await append.press("Enter")
  await expect(log).toContainText("Deployment check 1 passed")
  await expect.poll(bottomGap).toBeLessThanOrEqual(1)

  await log.press("Home")
  await expect.poll(scrollTop).toBeLessThanOrEqual(1)
  await append.press("Enter")
  await expect(log).toContainText("Deployment check 2 passed")
  await expect(page.getByText("New messages below.")).toBeVisible()
  await expect.poll(scrollTop).toBeLessThanOrEqual(1)

  await jump.press("Enter")
  await expect(jump).toBeFocused()
  await expect(page.getByText("Following latest messages.")).toBeVisible()
  await expect.poll(bottomGap).toBeLessThanOrEqual(1)
})
