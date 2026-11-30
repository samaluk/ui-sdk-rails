import { expect, test } from "@playwright/test"

test("pagination restores its server-rendered range before Turbo caches the page", async ({
  page,
}) => {
  await page.goto("/?fixture=pagination")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")

  const navigation = page.getByRole("navigation", { name: "Results pages" })
  await page.getByRole("button", { name: "Go to page 7" }).click()
  await expect(navigation.locator('[aria-current="page"]')).toHaveText("7")

  // Record the markup Turbo will clone, after the adapter's before-cache listener.
  await page.evaluate(() => {
    document.addEventListener(
      "turbo:before-cache",
      () => {
        const range = [...document.querySelectorAll("[data-ui-range-page]")].map((node) =>
          node.textContent?.trim(),
        )
        const current = document.querySelector('[aria-current="page"]')?.textContent?.trim()
        sessionStorage.setItem("cached-pagination", JSON.stringify({ range, current }))
      },
      { once: true },
    )
    const link = document.createElement("a")
    link.href = "/lifecycle/elsewhere"
    link.textContent = "Leave pagination"
    document.body.append(link)
  })
  await page.getByRole("link", { name: "Leave pagination" }).click()
  await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
  const snapshot = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("cached-pagination")!),
  )
  expect(snapshot).toEqual({
    range: Array.from({ length: 10 }, (_, index) => String(index + 1)),
    current: "1",
  })

  await page.goBack()
  await expect(navigation.locator('[aria-current="page"]')).toHaveText("1")
})
