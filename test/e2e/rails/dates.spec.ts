import { expect, test } from "@playwright/test"

test.describe("date markup before Stimulus runs", () => {
  test.use({ javaScriptEnabled: false })

  test("calendar identifies its initial month, dates, and selection", async ({ page }) => {
    await page.goto("/?fixture=calendar&value=2026-10-20")
    const grid = page.getByRole("grid", { name: "October 2026" })
    const date = grid.getByRole("gridcell", { name: "Tuesday, October 20, 2026" })
    await expect(date).toHaveAttribute("aria-selected", "true")
    await expect(date).toHaveAttribute("tabindex", "0")
    await expect(grid.getByRole("columnheader", { name: "Tuesday" })).toBeVisible()
  })

  test("date picker shows its initial value and keeps the unopened dialog hidden", async ({
    page,
  }) => {
    await page.goto("/?fixture=date-picker&value=2026-10-20")
    await expect(page.getByRole("textbox", { name: "Due date" })).toHaveValue("10/20/2026")
    await expect(page.getByRole("textbox", { name: "Due date" })).toHaveAccessibleDescription(
      "MM/DD/YYYY",
    )
    await expect(page.getByRole("button", { name: "Choose date" })).toHaveAttribute(
      "aria-expanded",
      "false",
    )
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.locator('input[type="hidden"][name="due"]')).toHaveValue("2026-10-20")
  })
})

test("a pre-rendered calendar cell is reused when Stimulus connects", async ({ page }) => {
  let loadJavaScript!: () => void
  const blocked = new Promise<void>((resolve) => {
    loadJavaScript = resolve
  })
  await page.route("**/assets/application.js", async (route) => {
    await blocked
    await route.continue()
  })
  await page.goto("/?fixture=calendar&value=2026-10-20", { waitUntil: "commit" })
  const cell = page.getByRole("gridcell", { name: "Tuesday, October 20, 2026", exact: true })
  try {
    await expect(cell).toHaveAttribute("aria-selected", "true")
    await cell.evaluate((element) => element.setAttribute("data-node-identity", "original"))
  } finally {
    loadJavaScript()
  }
  await expect(page.locator("body[data-mounted]")).toBeAttached()
  await expect(cell).toHaveAttribute("data-node-identity", "original")
  await cell.focus()
  await page.keyboard.press("ArrowRight")
  await expect(
    page.getByRole("gridcell", {
      name: "Wednesday, October 21, 2026",
      exact: true,
    }),
  ).toBeFocused()
})

test("calendar reconciles generated parts when the month count changes", async ({ page }) => {
  await page.goto("/?fixture=calendar")
  await expect(page.locator("body[data-mounted]")).toBeAttached()
  const calendar = page.locator('[data-ui-primitive-value="calendar"]')
  await calendar.evaluate((element) => {
    const options = JSON.parse(element.getAttribute("data-ui-options-value") || "{}")
    element.setAttribute("data-ui-options-value", JSON.stringify({ ...options, months: 2 }))
  })
  await expect(page.getByRole("grid")).toHaveCount(2)
  await expect(page.getByRole("grid", { name: "November 2026" })).toBeVisible()
  await calendar.evaluate((element) => {
    const options = JSON.parse(element.getAttribute("data-ui-options-value") || "{}")
    element.setAttribute("data-ui-options-value", JSON.stringify({ ...options, months: 1 }))
  })
  await expect(page.getByRole("grid")).toHaveCount(1)
})

test("date picker calendar selection and Clear report native form changes", async ({ page }) => {
  await page.goto("/?fixture=date-picker&value=2026-10-20")
  await expect(page.locator("body[data-mounted]")).toBeAttached()
  const form = page.locator("form")
  await form.evaluate((element: HTMLFormElement) => {
    const events: string[] = []
    const record = (event: Event) => {
      events.push(`${event.type}:${new FormData(element).get("due") ?? ""}`)
      element.dataset.dateEvents = events.join(",")
    }
    element.addEventListener("input", record)
    element.addEventListener("change", record)
  })

  await page.getByRole("button", { name: "Choose date" }).click()
  await page.getByRole("gridcell", { name: "Wednesday, October 21, 2026", exact: true }).click()
  await expect(form).toHaveAttribute("data-date-events", "input:2026-10-21,change:2026-10-21")
  await page.getByRole("button", { name: "Clear" }).click()
  await expect(form).toHaveAttribute(
    "data-date-events",
    "input:2026-10-21,change:2026-10-21,input:,change:",
  )
})
