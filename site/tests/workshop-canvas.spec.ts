import { expect, test } from "@playwright/test"

test("dashboard card moves and resizes with keyboard and pointer", async ({ page }) => {
  await page.goto("./examples/workshop-layout/")
  const card = page.locator('[data-ui-part="card"]')
  const move = page.getByRole("button", { name: "Move metrics" })
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  await move.press("Alt+ArrowRight")
  await expect(card).toHaveCSS("left", "20px")
  await page.getByRole("button", { name: "Resize metrics" }).press("ArrowRight")
  await expect(card).toHaveCSS("width", "144px")

  const handle = (await move.boundingBox())!
  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 24, y + 12, { steps: 5 })
  await page.mouse.up()
  await expect(card).toHaveCSS("left", "44px")
  await expect(card).toHaveCSS("top", "28px")
})

test("schedule supports move, resize, remove and reset", async ({ page }) => {
  await page.goto("./examples/workshop-schedule/")
  const review = page.getByRole("button", { name: /Design review/ })
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  await review.press("ArrowRight")
  await expect(review).toHaveAccessibleName("Design review, 10.5 to 12.5")
  await review.press("Shift+ArrowRight")
  await expect(review).toHaveAccessibleName("Design review, 10.5 to 13")
  await review.press("Delete")
  await expect(review).toBeHidden()
  const reset = page.getByRole("button", { name: "Reset schedule" })
  await expect(reset).toBeFocused()
  await reset.click()
  await expect(review).toHaveAccessibleName("Design review, 10 to 12")
})

test("swipe actions reveal from the keyboard and snooze repeats while held", async ({ page }) => {
  await page.goto("./examples/workshop-inbox/")
  const row = page.getByRole("group", { name: "Proof ready" })
  const archive = page.getByRole("button", { name: "Archive" })
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  await expect(row.locator('[data-ui-part="actions"]')).toHaveAttribute("inert", "")
  await row.press("ArrowLeft")
  await expect(archive).toBeFocused()
  await archive.press("Escape")
  await expect(row).toBeFocused()
  await expect(row.locator('[data-ui-part="actions"]')).toHaveAttribute("inert", "")
  await page.getByRole("button", { name: "Message actions" }).click()
  await archive.click()
  await expect(page.getByRole("button", { name: "Restore" })).toBeFocused()

  const snooze = page.getByRole("button", { name: "Snooze +5 min" })
  const minutes = page.getByRole("status", { name: "Snooze duration" })
  await snooze.press("Space")
  await expect(minutes).toHaveText("5 min")
  await page.keyboard.down("Space")
  try {
    await expect
      .poll(async () => parseInt(await minutes.innerText(), 10))
      .toBeGreaterThanOrEqual(15)
  } finally {
    await page.keyboard.up("Space")
  }
})

test("theme preview is reversible and the two-axis point follows arrows", async ({ page }) => {
  await page.goto("./examples/workshop-style/")
  const clay = page.getByRole("button", { name: "Clay" })
  const tile = page.locator('[data-ui-part="tile"]')
  const thumb = page.getByRole("slider", { name: "Highlight position" })
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  await clay.focus()
  await expect(tile).toHaveAttribute("data-theme", "clay")
  await expect(clay).toHaveAttribute("aria-pressed", "false")
  await clay.press("Escape")
  await expect(tile).toHaveAttribute("data-theme", "lagoon")
  await clay.press("Enter")
  await expect(clay).toHaveAttribute("aria-pressed", "true")
  await thumb.press("ArrowUp")
  await expect(thumb).toHaveAttribute("aria-valuetext", "Horizontal 45%, Vertical 50%")
  await thumb.press("ArrowRight")
  await expect(thumb).toHaveAttribute("aria-valuenow", "50")
})

test("routing connects the keyboard source to a target and zooms the world", async ({ page }) => {
  await page.goto("./examples/workshop-routing/")
  const feed = page.getByRole("button", { name: "Events" })
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  await feed.press("Enter")
  await expect(feed).toHaveAttribute("data-route-role", "source")
  await feed.press("ArrowRight")
  await expect(page.locator('[data-route-role="target"]')).toHaveCount(1)
  await feed.press("Enter")
  await expect(page.getByRole("status")).toHaveText(/Events → (Audit log|Alerts)/)
  await expect(page.locator('[data-ui-part="connection"]')).toBeVisible()
  const world = page.locator('[data-ui-part="world"]')
  await page.getByRole("button", { name: "Zoom in" }).click()
  await expect(world).toHaveAttribute("style", /scale\(1.25\)/)
  await page.getByRole("button", { name: "Reset view" }).click()
  await expect(world).toHaveAttribute("style", /scale\(1\)/)
  await page.getByRole("button", { name: "Route to audit log" }).click()
  await expect(page.getByRole("status")).toHaveText("Events → Audit log")

  const from = (await feed.boundingBox())!
  const to = (await page.getByText("Alerts", { exact: true }).boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByRole("status")).toHaveText("Events → Alerts")
})
