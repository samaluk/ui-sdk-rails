import { expect, test, type Page } from "@playwright/test"

// Leave the page through Turbo Drive and record the snapshot Turbo will clone,
// after the adapter's before-cache listener has restored the server HTML.
async function leaveAndCapture(page: Page, selector: string) {
  await page.evaluate((selector) => {
    document.addEventListener(
      "turbo:before-cache",
      () => {
        const html = [...document.querySelectorAll(selector)].map((node) => node.outerHTML)
        sessionStorage.setItem("cached-parts", JSON.stringify(html))
      },
      { once: true },
    )
    const link = document.createElement("a")
    link.href = "/lifecycle/elsewhere"
    link.textContent = "Leave fixture"
    document.body.append(link)
  }, selector)
  await page.getByRole("link", { name: "Leave fixture" }).click()
  await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
  const cached = await page.evaluate(() => JSON.parse(sessionStorage.getItem("cached-parts")!))
  await page.goBack()
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  return cached as string[]
}

test("menu shortcuts are generated again after Turbo restores a cached page", async ({ page }) => {
  await page.goto("/?fixture=menu")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const shortcut = page.locator('[data-ui-part="item"] > [data-ui-part="shortcut"]')
  await expect(shortcut).toHaveCount(2)

  const cached = await leaveAndCapture(page, '[data-ui-part="shortcut"]')
  expect(cached).toEqual([])
  await expect(shortcut).toHaveCount(2)
})

test("generated file rows stay out of the Turbo snapshot", async ({ page }) => {
  await page.goto("/?fixture=file-input")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const files = page.getByRole("list", { name: "Attached files" })
  await page.locator('#attachments input[type="file"]').setInputFiles({
    name: "notes.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("notes"),
  })
  await expect(files.getByText("notes.pdf")).toBeVisible()

  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  const cached = await leaveAndCapture(page, '.file-list > [data-ui-part="item"]')
  expect(cached).toEqual([])
  await expect(files.locator(':scope > [data-ui-part="item"]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test("a generated field error is cleared before Turbo caches the page", async ({ page }) => {
  await page.goto("/?fixture=form")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const username = page.getByLabel("Username")
  const error = page.locator('[data-field-name="username"] [data-ui-part="error"]')
  await username.fill("ab")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(error).not.toBeEmpty()
  const message = (await error.textContent())!

  const cached = await leaveAndCapture(page, '[data-field-name="username"] [data-ui-part="error"]')
  expect(cached).toHaveLength(1)
  expect(cached[0]).not.toContain(message)
  await expect(error).toBeEmpty()
})
