import { expect, test } from "@playwright/test"

test("the spatial toolbar moves focus by position and recovers it after reorder and removal", async ({
  page,
}) => {
  await page.goto("./examples/workshop-spatial-toolbar/")
  const toolbar = page.getByRole("toolbar", { name: "Quick actions" })
  await expect(toolbar).toHaveAttribute("data-ui-connected", "")
  const draft = toolbar.getByRole("button", { name: "Draft" })
  const schedule = toolbar.getByRole("button", { name: "Schedule" })
  const review = toolbar.getByRole("button", { name: "Review" })

  await draft.focus()
  await page.keyboard.press("ArrowRight")
  await expect(review).toBeFocused()
  await page.keyboard.press("m")
  await expect(toolbar.getByRole("button").last()).toHaveText("Review")
  await expect(review).toBeFocused()
  await page.keyboard.press("Delete")
  await expect(review).toHaveCount(0)
  await expect(draft).toBeFocused()
  await expect(schedule).toHaveAttribute("tabindex", "-1")
})

test("the job grid focuses a virtual row and edits its label in place", async ({ page }) => {
  await page.goto("./examples/workshop-editable-grid/")
  const grid = page.getByRole("grid", { name: "Scheduled jobs" })
  await expect(grid.locator("[data-virtual]")).toBeAttached()
  expect(await grid.getByRole("row").count()).toBeLessThan(30)
  await grid.getByRole("gridcell", { name: "Job 1", exact: true }).focus()
  await page.keyboard.press("Control+End")
  await expect(grid.getByRole("row", { name: "Job 500 Queued" }).getByText("Queued")).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await page.keyboard.press("F2")

  const editor = grid.getByRole("textbox", { name: "Job label" })
  await expect(editor).toHaveValue("Job 500")
  await editor.fill("Nightly backup")
  await editor.press("Enter")
  const label = grid.getByRole("gridcell", { name: "Nightly backup" })
  await expect(label).toBeFocused()
  await page.keyboard.press("Enter")
  await editor.fill("Changed again")
  await editor.press("Escape")
  await expect(label).toBeFocused()
})

test("the hour picker advances from 03:00 to 07:00, skipping the disabled hour", async ({
  page,
}) => {
  await page.goto("./examples/workshop-scroll-picker/")
  const list = page.getByRole("listbox", { name: "Reminder hour" })
  await expect(list).toHaveAttribute("data-ui-connected", "")
  const initial = list.getByRole("option", { name: "03:00" })
  await expect(initial).toHaveAttribute("aria-selected", "true")
  await initial.focus()
  await page.keyboard.press("PageDown")
  await expect(list.getByRole("option", { name: "07:00" })).toHaveAttribute("aria-selected", "true")
})
