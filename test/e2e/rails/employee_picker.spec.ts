import { expect, test } from "@playwright/test"

test("a composed employee picker accepts keyboard selection and submits Rails array parameters", async ({
  page,
}) => {
  await page.goto("/?fixture=employee-picker")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const input = page.getByRole("combobox", { name: "Employees" })
  const summary = page.getByRole("status", { name: "Selection summary" })
  await expect(summary).toHaveText("1 employee selected")

  await input.fill("design")
  await expect(page.getByRole("option", { name: "Maya Ochoa" })).toBeVisible()
  await input.press("ArrowDown")
  await input.press("Enter")
  await expect(summary).toHaveText("2 employees selected")

  await page.getByRole("button", { name: "Remove Ada Chen" }).click()
  await expect(summary).toHaveText("1 employee selected")
  await expect(page.getByRole("button", { name: "Remove Maya Ochoa" })).toBeVisible()

  await page.getByRole("button", { name: "Assign employees" }).click()
  await expect(page.getByRole("status", { name: "Submitted employees" })).toHaveText("Maya Ochoa")
  expect(new URL(page.url()).searchParams.getAll("assignment[employee_ids][]")).toEqual([
    "employee-maya",
  ])
})
