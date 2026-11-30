import { expect, test } from "@playwright/test"

test("same-page anchors keep the current primitive connected with Turbo active", async ({
  page,
}) => {
  await page.goto("/?fixture=tabs-render")
  const tabs = page.getByRole("tablist", { name: "Project" })
  const activity = tabs.getByRole("tab", { name: "Activity" })
  const overview = tabs.getByRole("tab", { name: "Overview" })
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")

  await activity.click()
  await expect(page).toHaveURL(/#activity$/)
  await expect(activity).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("tabpanel", { name: "Activity" })).toBeVisible()

  await overview.click()
  await expect(page).toHaveURL(/#overview$/)
  await expect(overview).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("tabpanel", { name: "Overview" })).toBeVisible()
})
