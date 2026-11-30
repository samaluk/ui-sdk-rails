import { expect, test, type Page } from "@playwright/test"

function fields(page: Page) {
  return {
    name: page.getByRole("textbox", { name: "Display name" }),
    enabled: page.getByRole("switch", { name: "Enable notifications" }),
    locked: page.getByRole("switch", { name: "Managed by your administrator" }),
    email: page.getByRole("checkbox", { name: "Email", exact: true }),
    sms: page.getByRole("checkbox", { name: "SMS", exact: true }),
    pager: page.getByRole("checkbox", { name: "Pager", exact: true }),
    save: page.getByRole("button", { name: "Save settings" }),
  }
}

async function submitted(page: Page) {
  await expect(page.getByRole("heading", { name: "Settings saved" })).toBeVisible()
  return JSON.parse((await page.getByTestId("submitted-params").textContent())!)
}

test("native form submission sends checked values and excludes disabled inputs", async ({
  page,
}) => {
  await page.goto("/forms?native=1")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const { enabled, locked, pager, sms, save } = fields(page)
  await expect(locked).toBeDisabled()
  await expect(pager).toBeDisabled()
  await enabled.click()
  await sms.click()
  await save.click()
  expect(await submitted(page)).toEqual({
    name: "Taylor",
    profile_attributes: { channels: ["email", "sms"] },
  })
})

test("native constraint validation and reset follow model-backed defaults", async ({ page }) => {
  await page.goto("/forms")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const { enabled, email, sms, save } = fields(page)
  await email.click()
  await enabled.click()
  expect(await save.evaluate((button) => button.form!.checkValidity())).toBe(false)
  await sms.click()
  expect(await save.evaluate((button) => button.form!.checkValidity())).toBe(true)
  await page.getByRole("button", { name: "Reset" }).click()
  await expect(enabled).toHaveAttribute("aria-checked", "true")
  await expect(email).toHaveAttribute("aria-checked", "true")
  await expect(sms).toHaveAttribute("aria-checked", "false")
  await save.click()
  expect(await submitted(page)).toEqual({
    name: "Taylor",
    enabled: "on",
    profile_attributes: { channels: ["email"] },
  })
})

test("Turbo failure renders submitted state and allows a corrected resubmission", async ({
  page,
}) => {
  await page.goto("/forms")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const { name, enabled, email, sms, save } = fields(page)
  await name.fill("Reserved")
  await enabled.click()
  await sms.click()
  await email.click()
  const response = page.waitForResponse(
    (candidate) => candidate.request().method() === "POST" && candidate.url().endsWith("/forms"),
  )
  await save.click()
  expect((await response).status()).toBe(422)
  await expect(page.getByRole("alert")).toContainText("Name is already taken")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await expect(name).toHaveValue("Reserved")
  await expect(name).toHaveAttribute("aria-invalid", "true")
  await expect(enabled).toHaveAttribute("aria-checked", "false")
  await expect(email).toHaveAttribute("aria-checked", "false")
  await expect(sms).toHaveAttribute("aria-checked", "true")
  await name.fill("Morgan")
  await enabled.click()
  await save.click()
  expect(await submitted(page)).toEqual({
    name: "Morgan",
    enabled: "on",
    profile_attributes: { channels: ["sms"] },
  })
})
