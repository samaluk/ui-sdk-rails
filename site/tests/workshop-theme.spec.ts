import { expect, test } from "@playwright/test"

test("the theme workshop follows the system and persists a scoped override", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("./examples/workshop-theme/")

  const preview = page.getByRole("region", { name: "Theme preview" })
  const choice = preview.getByLabel("Appearance")
  const resolved = preview.getByRole("status")
  await expect(choice).toHaveValue("system")
  await expect(resolved).toHaveText("dark")
  await expect(preview).toHaveCSS("background-color", "rgb(37, 40, 46)")

  await page.emulateMedia({ colorScheme: "light" })
  await expect(resolved).toHaveText("light")
  await expect(preview).toHaveCSS("background-color", "rgb(248, 245, 241)")

  await choice.selectOption("dark")
  await expect(preview).toHaveAttribute("data-color-scheme", "dark")
  await expect(resolved).toHaveText("dark")
  await expect(page.locator("html")).not.toHaveAttribute("data-color-scheme")
  await page.reload()
  await expect(choice).toHaveValue("dark")
  await expect(preview).toHaveCSS("background-color", "rgb(37, 40, 46)")

  await choice.selectOption("system")
  await expect(resolved).toHaveText("light")
  await expect(preview).toHaveCSS("background-color", "rgb(248, 245, 241)")
})

test.describe("before JavaScript connects", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "dark" })

  test("CSS honors the browser theme from the Rails-rendered system choice", async ({ page }) => {
    await page.goto("./examples/workshop-theme/")
    const preview = page.getByRole("region", { name: "Theme preview" })
    await expect(preview).toHaveAttribute("data-color-scheme", "system")
    await expect(preview.getByLabel("Appearance")).toHaveValue("system")
    await expect(preview).toHaveCSS("background-color", "rgb(37, 40, 46)")
  })
})
