import { expect, test } from "@playwright/test"

test("the agent can read and rename one draft and the policy rejects a clear", async ({ page }) => {
  await page.goto("./examples/workshop-agent/")
  const draft = page.getByRole("textbox", { name: "Draft project name" })
  const result = page.getByRole("status")
  await expect(draft).toHaveAttribute("data-ui-connected", "")
  await expect(draft).toHaveValue("Apollo")

  await page.getByRole("button", { name: "Read draft" }).click()
  await expect(result).toHaveText("Assistant read “Apollo”.")
  await page.getByRole("button", { name: "Apply suggestion" }).click()
  await expect(draft).toHaveValue("Apollo roadmap")
  await expect(result).toHaveText("Assistant updated the draft to “Apollo roadmap”.")

  await page.getByRole("button", { name: "Try to clear" }).click()
  await expect(result).toHaveText(/The app refused clear on c\d+\./)
  await expect(draft).toHaveValue("Apollo roadmap")
})
