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

for (const [handleName, property, committed] of [
  ["Move metrics", "left", "68px"],
  ["Resize metrics", "width", "192px"],
]) {
  test(`${handleName} snaps the draft, cancels on Escape and commits on drop`, async ({ page }) => {
    await page.goto("./examples/workshop-layout/")
    await expect(page.locator("[data-ui-connected]")).toBeAttached()
    const card = page.locator('[data-ui-part="card"]')
    const column = page.locator('[data-ui-part="column"]')
    const handle = (await page.getByRole("button", { name: handleName }).boundingBox())!
    const x = handle.x + handle.width / 2
    const y = handle.y + handle.height / 2
    const dragToColumn = async () => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      // The unsnapped edge would be at 204. Both handles pull it to 208.
      await page.mouse.move(x + 48, y, { steps: 4 })
      await expect(column).toHaveAttribute("data-aligned", "")
      const draft = (await card.boundingBox())!
      expect(draft.x + draft.width).toBeCloseTo((await column.boundingBox())!.x, 0)
    }
    await dragToColumn()
    await page.keyboard.press("Escape")
    await page.mouse.up()
    await expect(column).not.toHaveAttribute("data-aligned")
    await expect(card).toHaveCSS("left", "16px")
    await expect(card).toHaveCSS("width", "140px")

    await dragToColumn()
    await page.mouse.up()
    await expect(column).not.toHaveAttribute("data-aligned")
    await expect(card).toHaveCSS(property, committed)
  })
}

test("drawing from blank space replaces the frame and retains its keyboard handles", async ({
  page,
}) => {
  await page.goto("./examples/workshop-layout/")
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  const board = page.locator('[data-ui-part="board"]')
  const card = page.locator('[data-ui-part="card"]')
  const origin = await board.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    return { x: rect.left + el.clientLeft, y: rect.top + el.clientTop }
  })
  await page.mouse.move(origin.x + 8, origin.y + 128)
  await page.mouse.down()
  await page.mouse.move(origin.x + 140, origin.y + 64, { steps: 4 })
  await page.mouse.up()
  await expect(card).toHaveCSS("left", "8px")
  await expect(card).toHaveCSS("top", "64px")
  await expect(card).toHaveCSS("width", "132px")
  await expect(card).toHaveCSS("height", "64px")
  await page.getByRole("button", { name: "Move metrics" }).press("Alt+ArrowRight")
  await expect(card).toHaveCSS("left", "12px")

  const size = await board.evaluate((el) => ({ width: el.clientWidth, height: el.clientHeight }))
  const right = origin.x + size.width
  const bottom = origin.y + size.height
  await page.mouse.move(right - 16, bottom - 16)
  await page.mouse.down()
  await page.mouse.move(right - 4, bottom - 4, { steps: 4 })
  await page.mouse.up()
  const corner = (await card.boundingBox())!
  expect(corner.x + corner.width).toBeCloseTo(right, 0)
  expect(corner.y + corner.height).toBeCloseTo(bottom, 0)

  // Drawing toward the other corner with Shift keeps a square with usable handles.
  await page.keyboard.down("Shift")
  await page.mouse.move(origin.x + 16, origin.y + 16)
  await page.mouse.down()
  await page.mouse.move(origin.x + 4, origin.y + 4, { steps: 4 })
  await page.mouse.up()
  await page.keyboard.up("Shift")
  const square = (await card.boundingBox())!
  await expect(card).toHaveCSS("width", "124px")
  await expect(card).toHaveCSS("height", "124px")
  expect(square.x).toBeGreaterThanOrEqual(origin.x)
  expect(square.y).toBeGreaterThanOrEqual(origin.y)
  for (const name of ["Move metrics", "Resize metrics"]) {
    const handle = (await page.getByRole("button", { name }).boundingBox())!
    expect(handle.x + handle.width).toBeLessThanOrEqual(square.x + square.width)
    expect(handle.y + handle.height).toBeLessThanOrEqual(square.y + square.height)
  }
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

test("pan from Events and fit every port above the view controls", async ({ page }) => {
  await page.goto("./examples/workshop-routing/")
  await expect(page.locator("[data-ui-connected]")).toBeAttached()
  const surface = page.getByRole("region", { name: "Routing canvas" })
  const feed = page.getByRole("button", { name: "Events" })
  const start = (await feed.boundingBox())!
  await surface.focus()
  await page.keyboard.down("Space")
  await expect(surface).toHaveAttribute("data-panning", "")
  await page.mouse.move(start.x + 12, start.y + 8)
  await page.mouse.down()
  await page.mouse.move(start.x + 72, start.y + 48, { steps: 5 })
  await page.mouse.up()
  await page.keyboard.up("Space")
  await expect(surface).not.toHaveAttribute("data-panning")
  expect((await feed.boundingBox())!.x).toBeCloseTo(start.x + 60, 0)
  const moved = (await feed.boundingBox())!
  await page.mouse.move(moved.x + 12, moved.y + 8)
  await page.mouse.down({ button: "middle" })
  await page.mouse.move(moved.x - 18, moved.y + 8, { steps: 4 })
  await page.mouse.up({ button: "middle" })
  expect((await feed.boundingBox())!.x).toBeCloseTo(moved.x - 30, 0)
  await expect(feed).not.toHaveAttribute("data-route-role", "source")
  await expect(page.getByRole("status")).toHaveText("Choose a destination")

  await page.getByRole("button", { name: "Fit routes" }).click()
  const frame = (await surface.boundingBox())!
  const tools = (await page.getByRole("button", { name: "Fit routes" }).boundingBox())!
  const ports = await page.locator('[data-ui-part="port"]').all()
  const boxes = await Promise.all(ports.map((port) => port.boundingBox()))
  const top = Math.min(...boxes.map((box) => box!.y))
  const bottom = Math.max(...boxes.map((box) => box!.y + box!.height))
  expect(bottom).toBeLessThan(tools.y)
  // Core centers the route diagram in the area left above the toolbar.
  expect(top - frame.y).toBeCloseTo(tools.y - bottom, 0)
})
