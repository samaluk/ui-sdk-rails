import { expect, test } from "@playwright/test"

test("the custom Mute primitive reacts to native keyboard activation", async ({ page }) => {
  await page.goto("./examples/workshop-mute/")
  const toggle = page.getByRole("button", { name: "Mute" })
  await expect(toggle).toHaveAttribute("data-ui-connected", "")
  await expect(toggle).toHaveAttribute("aria-pressed", "false")
  await toggle.press("Space")
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await expect(toggle).toBeFocused()
  await toggle.press("Enter")
  await expect(toggle).toHaveAttribute("aria-pressed", "false")
})
